"""Read CWC's published station forecasts for supported Karnataka districts."""

from __future__ import annotations

import csv
import io
import math
from datetime import date, datetime, timezone
from threading import Lock
from time import monotonic
from urllib.error import URLError
from urllib.request import Request, urlopen

from app.contracts import CwcDistrictForecastResponse, CwcForecastDay, CwcForecastStation
from app.environmental_data import DISTRICT_NAMES

CWC_TABLE_URL = "https://aff.india-water.gov.in/textdata/Floodday_table_view_header.txt"
CWC_PORTAL_URL = "https://aff.india-water.gov.in/"
CACHE_SECONDS = 180
MAX_TABLE_BYTES = 500_000
FORECAST_DAYS = 7

DISTRICT_SOURCE_ALIASES = {
    "belagavi": {"BELGAUM"},
    "ballari": {"BELLARY"},
    "vijayapura": {"BIJAPUR"},
    "kalaburagi": {"GULBARGA", "KALABURGI"},
    "kodagu": {"COORG"},
    "mysuru": {"MYSORE"},
    "shivamogga": {"SHIMOGA"},
    "tumakuru": {"TUMKUR"},
    "chamarajanagar": {"CHAMARAJANAGARA"},
    "bengaluru-rural": {"BANGALORE RURAL", "BENGALURU NORTH"},
    "bengaluru-urban": {"BANGALORE URBAN"},
    "bengaluru-south": {"RAMANAGARA"},
    "chikkaballapur": {"CHIKKABALLAPURA"},
    "yadgiri": {"YADGIR"},
}


class CwcForecastUnavailable(RuntimeError):
    """CWC's public advisory forecast table could not be read safely."""


_cache_lock = Lock()
_cache_at = 0.0
_cache_rows: list[dict[str, str]] = []


def _load_rows() -> list[dict[str, str]]:
    global _cache_at, _cache_rows
    with _cache_lock:
        if _cache_rows and monotonic() - _cache_at < CACHE_SECONDS:
            return list(_cache_rows)

        request = Request(
            CWC_TABLE_URL,
            headers={"Accept": "text/plain,text/csv", "User-Agent": "FloodWarningProject/1.0"},
        )
        try:
            with urlopen(request, timeout=12) as response:
                if response.status != 200:
                    raise CwcForecastUnavailable("CWC forecast source returned an error.")
                content = response.read(MAX_TABLE_BYTES + 1)
        except (OSError, URLError, TimeoutError) as error:
            raise CwcForecastUnavailable("CWC forecast source is unavailable.") from error
        if len(content) > MAX_TABLE_BYTES:
            raise CwcForecastUnavailable("CWC forecast table exceeded the size limit.")

        try:
            decoded = content.decode("utf-8-sig")
            reader = csv.DictReader(io.StringIO(decoded))
            required = {"Station", "District", "State", "State_Abrevation", "WarningLevel", "DangerLevel", "HFL"}
            if not reader.fieldnames or not required.issubset(reader.fieldnames):
                raise CwcForecastUnavailable("CWC forecast table schema changed.")
            rows = [
                {key: (value or "").strip() for key, value in row.items() if key}
                for row in reader
            ]
        except (UnicodeError, csv.Error) as error:
            raise CwcForecastUnavailable("CWC forecast table could not be parsed.") from error
        if not rows:
            raise CwcForecastUnavailable("CWC forecast table contains no records.")

        _cache_rows = rows
        _cache_at = monotonic()
        return list(_cache_rows)


def _number(value: str | None) -> float | None:
    if not value:
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    return parsed if math.isfinite(parsed) else None


def _normalise_name(value: str) -> str:
    return " ".join(value.upper().replace("_", " ").replace("-", " ").split())


def _district_names(district_id: str) -> set[str]:
    canonical = _normalise_name(DISTRICT_NAMES[district_id])
    return {canonical, *(_normalise_name(name) for name in DISTRICT_SOURCE_ALIASES.get(district_id, set()))}


def _station_from_row(row: dict[str, str]) -> CwcForecastStation:
    observation_at = row.get("Date_WIMS") or None
    observation_status = "unknown"
    if observation_at:
        try:
            observation_date = datetime.strptime(observation_at[:10], "%Y-%m-%d").date()
            age_days = (date.today() - observation_date).days
            observation_status = "stale" if age_days > 1 or age_days < 0 else "fresh"
        except ValueError:
            observation_status = "unknown"
    days = [
        CwcForecastDay(
            date_label=row.get(f"ForecastDate{index}") or None,
            forecast_level_m=_number(row.get(f"ForecastDay{index}")),
            official_condition=row.get(f"ConditionDay{index}") or None,
        )
        for index in range(1, FORECAST_DAYS + 1)
    ]
    return CwcForecastStation(
        station_name=row["Station"],
        river=row.get("River") or None,
        district_name=row.get("District") or "",
        forecast_issued_at=row.get("timeofforecast") or None,
        last_observation_at=observation_at,
        observation_status=observation_status,
        current_level_m=_number(row.get("WIMS_Value")),
        warning_level_m=_number(row.get("WarningLevel")),
        danger_level_m=_number(row.get("DangerLevel")),
        highest_flood_level_m=_number(row.get("HFL")),
        current_official_condition=row.get("current_condition") or None,
        days=days,
    )


def get_cwc_district_forecast(district_id: str) -> CwcDistrictForecastResponse:
    if district_id not in DISTRICT_NAMES:
        raise KeyError(district_id)

    target_names = _district_names(district_id)
    matching_rows = [
        row
        for row in _load_rows()
        if _normalise_name(row.get("State", "")) in {"KARNATAKA", "KARNATAK"}
        and _normalise_name(row.get("District", "")) in target_names
    ]
    stations = [_station_from_row(row) for row in matching_rows if row.get("Station")]
    district_name = DISTRICT_NAMES[district_id]
    return CwcDistrictForecastResponse(
        district_id=district_id,
        district_name=district_name,
        coverage="available" if stations else "not_covered",
        retrieved_at=datetime.now(timezone.utc).isoformat(),
        source="Central Water Commission Advisory Flood Forecast",
        source_url=CWC_PORTAL_URL,
        stations=stations,
        note=(
            "These are official CWC forecasts for the listed forecasting station(s), not a "
            "district-wide flood guarantee. The condition labels are reproduced from CWC; "
            "station coverage is incomplete. No station record does not mean low risk."
        ),
    )
