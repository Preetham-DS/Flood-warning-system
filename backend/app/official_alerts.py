"""Read public flood-related alert summaries from NDMA SACHET's CAP feed."""

from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from xml.etree import ElementTree
from threading import Lock
from time import monotonic
from urllib.error import URLError
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen
import re

from app.contracts import OfficialAlert, OfficialAlertsResponse
from app.environmental_data import DISTRICT_NAMES

SACHET_FEED_URL = "https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml"
SACHET_HOST = "sachet.ndma.gov.in"
SACHET_SOURCE_URL = "https://sachet.ndma.gov.in/"
CACHE_SECONDS = 180
MAX_FEED_BYTES = 200_000

# The feed headlines contain alert text, not a structured flood-risk score.
FLOOD_TERMS = (
    "flood", "inundation", "waterlogging", "river overflow", "dam release",
    "heavy rain", "heavy rainfall", "cloudburst", "rise in river",
)

# Older/source spellings commonly used in official alert text.
DISTRICT_ALIASES = {
    "belagavi": ("belgaum",),
    "ballari": ("bellary",),
    "vijayapura": ("bijapur",),
    "kalaburagi": ("gulbarga", "kalaburgi"),
    "kodagu": ("coorg",),
    "mysuru": ("mysore",),
    "shivamogga": ("shimoga",),
    "tumakuru": ("tumkur",),
    "chamarajanagar": ("chamarajanagara",),
    "bengaluru-rural": ("bengaluru north", "bangalore rural"),
    "bengaluru-urban": ("bangalore urban",),
}


class SACHETUnavailable(RuntimeError):
    """The official alert feed could not be retrieved or parsed."""


class _AlertFeedParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.items: list[dict[str, str | None]] = []
        self._active: dict[str, str | None] | None = None
        self._capture: str | None = None
        self._text: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "a" and values.get("href"):
            parsed = urlparse(values["href"] or "")
            identifier = parse_qs(parsed.query).get("identifier", [""])[0]
            if parsed.hostname == SACHET_HOST and parsed.path.endswith("/FetchXMLFile") and identifier.isdigit():
                self._active = {
                    "identifier": identifier,
                    "headline": "",
                    "issued_at": None,
                    "source_url": values["href"],
                }
                self._capture = "headline"
                self._text = []
        elif tag == "span" and "comments" in (values.get("class") or "").split():
            self._capture = "issued_at"
            self._text = []

    def handle_data(self, data: str) -> None:
        if self._capture:
            self._text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._active and self._capture == "headline":
            self._active["headline"] = " ".join("".join(self._text).split())
            self.items.append(self._active)
            self._active = None
            self._capture = None
        elif tag == "span" and self._capture == "issued_at":
            if self.items:
                raw_date = " ".join("".join(self._text).split())
                try:
                    parsed = parsedate_to_datetime(raw_date)
                    self.items[-1]["issued_at"] = parsed.isoformat()
                except (TypeError, ValueError, OverflowError):
                    self.items[-1]["issued_at"] = None
            self._capture = None


_cache_lock = Lock()
_cache_at = 0.0
_cache_items: list[dict[str, str | None]] = []


def _get_feed_items() -> list[dict[str, str | None]]:
    global _cache_at, _cache_items
    with _cache_lock:
        if _cache_items and monotonic() - _cache_at < CACHE_SECONDS:
            return list(_cache_items)

        request = Request(
            SACHET_FEED_URL,
            headers={"Accept": "text/html,application/xml", "User-Agent": "FloodWarningProject/1.0"},
        )
        try:
            with urlopen(request, timeout=10) as response:
                if response.status != 200:
                    raise SACHETUnavailable("SACHET returned a non-success response.")
                content = response.read(MAX_FEED_BYTES + 1)
            if len(content) > MAX_FEED_BYTES:
                raise SACHETUnavailable("SACHET feed exceeded the size limit.")
            parser = _AlertFeedParser()
            parser.feed(content.decode("utf-8", errors="replace"))
            if not parser.items:
                raise SACHETUnavailable("SACHET feed contained no alert records.")
        except (OSError, URLError, TimeoutError, UnicodeError) as error:
            raise SACHETUnavailable("SACHET alert feed is unavailable.") from error

        _cache_items = parser.items
        _cache_at = monotonic()
        return list(_cache_items)


def _has_location(headline: str, district_id: str | None) -> bool:
    normalized = headline.casefold()
    def contains_place(term: str) -> bool:
        return re.search(r"(?<!\w)" + re.escape(term.casefold()) + r"(?!\w)", normalized) is not None

    if contains_place("Karnataka"):
        return True
    if district_id:
        terms = (DISTRICT_NAMES[district_id], *DISTRICT_ALIASES.get(district_id, ()))
        return any(contains_place(term) for term in terms)
    return any(contains_place(name) for name in DISTRICT_NAMES.values()) or any(
        contains_place(alias) for aliases in DISTRICT_ALIASES.values() for alias in aliases
    )


def _local_text(element: ElementTree.Element, name: str) -> str | None:
    for child in element.iter():
        if child.tag.rsplit("}", 1)[-1] == name and child.text:
            return child.text.strip()
    return None


def _parse_cap_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return parsed.astimezone(timezone.utc) if parsed.tzinfo else None


def _fetch_active_cap_record(
    item: dict[str, str | None], district_id: str | None, now: datetime
) -> OfficialAlert | None:
    source_url = item.get("source_url")
    if not source_url:
        return None
    parsed_url = urlparse(source_url)
    if parsed_url.scheme != "https" or parsed_url.hostname != SACHET_HOST:
        return None

    request = Request(source_url, headers={"Accept": "application/xml", "User-Agent": "FloodWarningProject/1.0"})
    try:
        with urlopen(request, timeout=6) as response:
            if response.status != 200:
                raise SACHETUnavailable("SACHET CAP record could not be retrieved.")
            content = response.read(65_537)
    except (OSError, URLError, TimeoutError) as error:
        raise SACHETUnavailable("SACHET CAP record could not be retrieved.") from error
    if len(content) > 65_536:
        raise SACHETUnavailable("SACHET CAP record exceeded the size limit.")

    try:
        root = ElementTree.fromstring(content)
    except ElementTree.ParseError as error:
        raise SACHETUnavailable("SACHET CAP record was invalid.") from error

    status = _local_text(root, "status")
    scope = _local_text(root, "scope")
    message_type = _local_text(root, "msgType")
    if status != "Actual" or scope != "Public" or message_type not in {"Alert", "Update"}:
        return None

    infos = [element for element in root.iter() if element.tag.rsplit("}", 1)[-1] == "info"]
    if not infos:
        return None
    info = next(
        (element for element in infos if (_local_text(element, "language") or "").startswith("en")),
        infos[0],
    )
    sent = _parse_cap_datetime(_local_text(root, "sent"))
    effective = _parse_cap_datetime(_local_text(info, "effective")) or sent
    expires = _parse_cap_datetime(_local_text(info, "expires"))
    if sent is None or effective is None or expires is None:
        return None
    if effective > now or expires <= now:
        return None

    headline = _local_text(info, "headline") or str(item.get("headline") or "")
    area_names = [
        element.text.strip()
        for element in info.iter()
        if element.tag.rsplit("}", 1)[-1] == "areaDesc" and element.text
    ]
    location_text = " ".join([headline, *area_names])
    if not any(term in location_text.casefold() for term in FLOOD_TERMS):
        return None
    if not _has_location(location_text, district_id):
        return None

    return OfficialAlert(
        identifier=_local_text(root, "identifier") or str(item.get("identifier") or ""),
        headline=headline,
        issued_at=sent.isoformat(),
        effective_at=effective.isoformat(),
        expires_at=expires.isoformat(),
        source_url=str(source_url),
    )


def get_official_alerts(district_id: str | None = None) -> OfficialAlertsResponse:
    if district_id is not None and district_id not in DISTRICT_NAMES:
        raise KeyError(district_id)

    alerts: list[OfficialAlert] = []
    unverified_candidates = 0
    now = datetime.now(timezone.utc)
    for item in _get_feed_items():
        headline = str(item.get("headline") or "")
        normalized = headline.casefold()
        if not any(term in normalized for term in FLOOD_TERMS):
            continue
        try:
            # Use CAP area descriptions for location matching: the feed headline
            # can omit the affected district even when the structured record has it.
            active_record = _fetch_active_cap_record(item, district_id, now)
        except SACHETUnavailable:
            unverified_candidates += 1
            continue
        if active_record:
            alerts.append(active_record)

    return OfficialAlertsResponse(
        source_url=SACHET_SOURCE_URL,
        retrieved_at=datetime.now(timezone.utc).isoformat(),
        district_id=district_id,
        alerts=alerts,
        unverified_candidates=unverified_candidates,
        note=(
            "This page relays active public CAP alerts from NDMA SACHET. "
            "It does not generate warnings, and no matching alert does not mean an area is safe."
        ),
    )
