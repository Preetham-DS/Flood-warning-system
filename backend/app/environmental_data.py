"""Environmental readings from Open-Meteo and CWC/NWDP for a chosen district."""

import json
import math
import os
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.contracts import (
    EnvironmentalDataResponse,
    EnvironmentalReading,
    RepresentativePoint,
    RiverStation,
)

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
OPEN_METEO_SOURCE_URL = "https://open-meteo.com/en/docs"
NWDP_API_URL = "https://nwdp.nwic.gov.in/api/3/action/datastore_search"
NWDP_SOURCE_URL = (
    "https://nwdp.nwic.gov.in/en/dataset/"
    "river-water-level-telemetry-hourly-central-water-commission-cwc"
)
GEOMETRY_PATH = (
    Path(__file__).resolve().parents[2]
    / "public"
    / "data"
    / "karnataka-district-boundaries.geojson"
)
GEOMETRY_SOURCE = "vardhan-maps low-resolution Karnataka district geometry"
GEOMETRY_VERSION = "vardhan-maps@0.19.0"
REQUEST_TIMEOUT_SECONDS = 12
PRECIPITATION_STALE_AFTER = timedelta(hours=2)

# These names mirror the standalone frontend catalog. Keep this list in sync
# when that catalog changes; a request can only select one of these stable IDs.
DISTRICT_NAMES = {
    "bagalkote": "Bagalkote",
    "ballari": "Ballari",
    "belagavi": "Belagavi",
    "bengaluru-rural": "Bengaluru Rural",
    "bengaluru-south": "Bengaluru South",
    "bengaluru-urban": "Bengaluru Urban",
    "bidar": "Bidar",
    "chamarajanagar": "Chamarajanagar",
    "chikkaballapur": "Chikkaballapur",
    "chikkamagaluru": "Chikkamagaluru",
    "chitradurga": "Chitradurga",
    "dakshina-kannada": "Dakshina Kannada",
    "davanagere": "Davanagere",
    "dharwad": "Dharwad",
    "gadag": "Gadag",
    "hassan": "Hassan",
    "haveri": "Haveri",
    "kalaburagi": "Kalaburagi",
    "kodagu": "Kodagu",
    "kolar": "Kolar",
    "koppal": "Koppal",
    "mandya": "Mandya",
    "mysuru": "Mysuru",
    "raichur": "Raichur",
    "shivamogga": "Shivamogga",
    "tumakuru": "Tumakuru",
    "udupi": "Udupi",
    "uttara-kannada": "Uttara Kannada",
    "vijayanagara": "Vijayanagara",
    "vijayapura": "Vijayapura",
    "yadgiri": "Yadgiri",
}

# NWDP's current hourly telemetry tables are split by basin. These five basin
# resources cover the Karnataka rivers represented in the portal's current
# 2026-2030 resource set. Empty district filters are normal and return no rows.
CWC_RESOURCES = (
    "d027c5ac-379d-4ac2-8ced-97b02b6edbc0",  # Cauvery
    "d80798b9-4b11-4626-8b63-964202ba7216",  # Krishna
    "2ef9e34a-4a1b-4fe9-a542-9f7623289f47",  # Pennar
    "88d6f0d7-52a9-46cd-a030-a7b39076083e",  # West flowing Tapi to Tadri
    "dc45c606-eaed-4e9e-a4f0-84152ff13e10",  # East flowing Pennar to Kanyakumari
)

SOURCE_NAME_ALIASES = {
    "bengaluru north": "bengaluru-rural",
    "chikkaballapura": "chikkaballapur",
    "coorg": "kodagu",
    "mysuru district": "mysuru",
    "shimoga": "shivamogga",
    "yadgir": "yadgiri",
}
PROVISIONAL_CROSSWALKS = {
    "bengaluru north": (
        "Provisional source-name crosswalk to Bengaluru Rural; not an official rename."
    )
}


class UnknownDistrict(ValueError):
    """The requested stable district ID is not in the supported catalog."""


class DistrictGeometryError(RuntimeError):
    """The repository-owned district geometry cannot provide a safe point."""


class ProviderError(RuntimeError):
    """A provider could not return a verifiable response."""


def _read_json(url: str) -> dict[str, Any]:
    request = Request(url, headers={"User-Agent": "flood-warning-demo/0.1"})
    try:
        with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
            payload = response.read()
        result = json.loads(payload)
    except (HTTPError, URLError, TimeoutError, OSError, UnicodeError, json.JSONDecodeError) as error:
        raise ProviderError from error
    if not isinstance(result, dict):
        raise ProviderError
    return result


def _normalized_feature_id(source_name: str) -> str | None:
    normalized = " ".join(source_name.strip().casefold().split())
    alias = SOURCE_NAME_ALIASES.get(normalized)
    if alias:
        return alias
    candidate = normalized.replace(" ", "-")
    return candidate if candidate in DISTRICT_NAMES else None


def _polygon_parts(geometry: dict[str, Any]) -> list[list[list[list[float]]]]:
    kind = geometry.get("type")
    coordinates = geometry.get("coordinates")
    if kind == "Polygon":
        parts = [coordinates]
    elif kind == "MultiPolygon":
        parts = coordinates
    else:
        raise DistrictGeometryError
    if not isinstance(parts, list) or not parts:
        raise DistrictGeometryError
    return parts


def _surface_intervals(rings: list[list[list[float]]]) -> list[tuple[float, float, float]]:
    """Return scanline interior intervals as (width, longitude, latitude)."""
    latitudes: set[float] = set()
    for ring in rings:
        for coordinate in ring:
            if (
                not isinstance(coordinate, list)
                or len(coordinate) < 2
                or not isinstance(coordinate[0], (int, float))
                or not isinstance(coordinate[1], (int, float))
                or not math.isfinite(coordinate[0])
                or not math.isfinite(coordinate[1])
            ):
                raise DistrictGeometryError
            latitudes.add(float(coordinate[1]))

    levels = sorted(latitudes)
    candidates: list[tuple[float, float, float]] = []
    for lower, upper in zip(levels, levels[1:]):
        latitude = (lower + upper) / 2
        crossings: list[float] = []
        for ring in rings:
            if len(ring) < 4:
                raise DistrictGeometryError
            for start, end in zip(ring, ring[1:]):
                x1, y1 = float(start[0]), float(start[1])
                x2, y2 = float(end[0]), float(end[1])
                if (y1 <= latitude < y2) or (y2 <= latitude < y1):
                    crossings.append(x1 + (latitude - y1) * (x2 - x1) / (y2 - y1))

        crossings.sort()
        for left, right in zip(crossings[::2], crossings[1::2]):
            if right > left:
                candidates.append(((right - left), (left + right) / 2, latitude))
    return candidates


def _point_on_surface(geometry: dict[str, Any]) -> tuple[float, float]:
    candidates: list[tuple[float, float, float]] = []
    for polygon in _polygon_parts(geometry):
        if not isinstance(polygon, list) or not polygon:
            raise DistrictGeometryError
        candidates.extend(_surface_intervals(polygon))
    if not candidates:
        raise DistrictGeometryError
    _, longitude, latitude = max(candidates, key=lambda candidate: candidate[0])
    return latitude, longitude


@lru_cache(maxsize=1)
def _district_features() -> dict[str, tuple[dict[str, Any], str, str | None]]:
    try:
        collection = json.loads(GEOMETRY_PATH.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError, RecursionError) as error:
        raise DistrictGeometryError from error
    if not isinstance(collection, dict) or collection.get("type") != "FeatureCollection":
        raise DistrictGeometryError
    features = collection.get("features")
    if not isinstance(features, list):
        raise DistrictGeometryError

    resolved: dict[str, tuple[dict[str, Any], str, str | None]] = {}
    for feature in features:
        if not isinstance(feature, dict):
            continue
        properties = feature.get("properties")
        geometry = feature.get("geometry")
        name = properties.get("name") if isinstance(properties, dict) else None
        if not isinstance(name, str) or not isinstance(geometry, dict):
            continue
        district_id = _normalized_feature_id(name)
        if district_id is None:
            continue
        if district_id in resolved:
            raise DistrictGeometryError
        resolved[district_id] = (
            geometry,
            name,
            PROVISIONAL_CROSSWALKS.get(" ".join(name.casefold().split())),
        )
    return resolved


def _point_in_ring(longitude: float, latitude: float, ring: list[list[float]]) -> bool:
    inside = False
    for start, end in zip(ring, ring[1:]):
        x1, y1 = float(start[0]), float(start[1])
        x2, y2 = float(end[0]), float(end[1])
        if (y1 > latitude) != (y2 > latitude):
            crossing = (x2 - x1) * (latitude - y1) / (y2 - y1) + x1
            if longitude < crossing:
                inside = not inside
    return inside


def _contains_point(geometry: dict[str, Any], longitude: float, latitude: float) -> bool:
    for polygon in _polygon_parts(geometry):
        if not polygon or not _point_in_ring(longitude, latitude, polygon[0]):
            continue
        if not any(_point_in_ring(longitude, latitude, hole) for hole in polygon[1:]):
            return True
    return False


def _get_point(district_id: str) -> tuple[RepresentativePoint, dict[str, Any]]:
    resolved = _district_features().get(district_id)
    if resolved is None:
        raise DistrictGeometryError
    geometry, feature_name, crosswalk_note = resolved
    latitude, longitude = _point_on_surface(geometry)
    return (
        RepresentativePoint(
            latitude=latitude,
            longitude=longitude,
            method="point_on_surface_scanline",
            geography_source=GEOMETRY_SOURCE,
            geography_version=GEOMETRY_VERSION,
            source_feature_name=feature_name,
            crosswalk_note=crosswalk_note,
        ),
        geometry,
    )


def get_district_representative_point(
    district_id: str,
) -> tuple[str, RepresentativePoint]:
    district_name = DISTRICT_NAMES.get(district_id)
    if district_name is None:
        raise UnknownDistrict
    point, _ = _get_point(district_id)
    return district_name, point


def _unavailable_reading(
    *, source: str, source_url: str, retrieved_at: str, note: str, status: str = "unavailable"
) -> EnvironmentalReading:
    return EnvironmentalReading(
        status=status, source=source, source_url=source_url, retrieved_at=retrieved_at, note=note
    )


def _get_precipitation(
    latitude: float, longitude: float
) -> EnvironmentalReading:
    source = "Open-Meteo"
    now = datetime.now(timezone.utc)
    retrieved_at = now.isoformat()
    query = urlencode(
        {
            "latitude": f"{latitude:.7f}",
            "longitude": f"{longitude:.7f}",
            "current": "precipitation",
            "timezone": "UTC",
            "timeformat": "iso8601",
        }
    )
    try:
        payload = _read_json(f"{OPEN_METEO_URL}?{query}")
        current = payload.get("current")
        units = payload.get("current_units")
        if not isinstance(current, dict) or not isinstance(units, dict):
            raise ProviderError
        value = current.get("precipitation")
        valid_time = current.get("time")
        if (
            not isinstance(value, (int, float))
            or not math.isfinite(value)
            or value < 0
            or units.get("precipitation") != "mm"
            or not isinstance(valid_time, str)
        ):
            raise ProviderError
        parsed_time = datetime.fromisoformat(valid_time.replace("Z", "+00:00"))
        if parsed_time.tzinfo is None:
            # The request explicitly asks for UTC; Open-Meteo currently returns
            # timezone="GMT" and utc_offset_seconds=0 without an ISO suffix.
            if payload.get("timezone") != "GMT" or payload.get("utc_offset_seconds") != 0:
                raise ProviderError
            parsed_time = parsed_time.replace(tzinfo=timezone.utc)
        elif parsed_time.utcoffset() is None:
            raise ProviderError
        age = now - parsed_time.astimezone(timezone.utc)
        if age < timedelta(minutes=-15):
            raise ProviderError
        status = "stale" if age > PRECIPITATION_STALE_AFTER else "available"
        note = (
            "Model estimate for the preceding hour at one representative point; "
            "it is not a station observation or a district-wide rainfall measurement."
        )
        if status == "stale":
            note += " The provider timestamp is older than two hours."
        return EnvironmentalReading(
            status=status,
            value=float(value),
            unit="mm",
            source=source,
            source_url=OPEN_METEO_SOURCE_URL,
            valid_time=parsed_time.isoformat(),
            time_zone="UTC",
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            note=note,
        )
    except (ProviderError, ValueError, TypeError, OverflowError):
        return _unavailable_reading(
            source=source,
            source_url=OPEN_METEO_SOURCE_URL,
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            status="error",
            note="Open-Meteo did not return a verifiable precipitation estimate.",
        )


def _fetch_cwc_resource(resource_id: str, district_name: str) -> list[dict[str, Any]]:
    query = urlencode(
        {
            "resource_id": resource_id,
            "filters": json.dumps(
                {"State LGD Code": "29", "District": district_name}, separators=(",", ":")
            ),
            "sort": "_id desc",
            "limit": "100",
        }
    )
    payload = _read_json(f"{NWDP_API_URL}?{query}")

    if payload.get("success") is not True:
        raise ProviderError
    result = payload.get("result")
    records = result.get("records") if isinstance(result, dict) else None
    if not isinstance(records, list):
        raise ProviderError
    return [record for record in records if isinstance(record, dict)]


def _validated_cwc_record(
    record: dict[str, Any], district_name: str, geometry: dict[str, Any]
) -> tuple[datetime, dict[str, Any], float] | None:
    if (
        record.get("Agency") != "CWC"
        or str(record.get("State LGD Code", "")).strip() != "29"
        or str(record.get("State", "")).strip().casefold() != "karnataka"
        or str(record.get("District", "")).strip().casefold() != district_name.casefold()
    ):
        return None
    station = record.get("Station")
    lat_raw, lon_raw = record.get("Latitude"), record.get("Longitude")
    reading_raw = record.get("River Water Level Telemetry Hourly (meter)")
    time_raw = record.get("Data Acquisition Time")
    if not all(isinstance(value, str) and value.strip() for value in (station, lat_raw, lon_raw, time_raw)):
        return None
    try:
        latitude = float(lat_raw)
        longitude = float(lon_raw)
        value = float(reading_raw)
        valid_time = datetime.strptime(time_raw.strip(), "%d-%m-%Y %H:%M")
    except (TypeError, ValueError, OverflowError):
        return None
    if (
        not math.isfinite(latitude)
        or not math.isfinite(longitude)
        or not math.isfinite(value)
        or value < 0
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
        or not _contains_point(geometry, longitude, latitude)
    ):
        return None
    river = record.get("River")
    return valid_time, record, value


def _get_river_level(district_name: str, geometry: dict[str, Any]) -> EnvironmentalReading:
    source = "Central Water Commission (CWC) via National Water Data Portal (NWDP)"
    retrieved_at = datetime.now(timezone.utc).isoformat()
    results: list[list[dict[str, Any]]] = []
    failed = False
    with ThreadPoolExecutor(max_workers=len(CWC_RESOURCES)) as pool:
        futures = {
            pool.submit(_fetch_cwc_resource, resource_id, district_name): resource_id
            for resource_id in CWC_RESOURCES
        }
        for future in as_completed(futures):
            try:
                results.append(future.result())
            except ProviderError:
                failed = True

    candidates = [
        verified
        for records in results
        for record in records
        if (verified := _validated_cwc_record(record, district_name, geometry)) is not None
    ]
    if not candidates:
        return _unavailable_reading(
            source=source,
            source_url=NWDP_SOURCE_URL,
            retrieved_at=datetime.now(timezone.utc).isoformat(),
            status="error" if failed else "unavailable",
            note=(
                "CWC/NWDP could not be checked completely right now."
                if failed
                else "No CWC station with verifiable district, location, units, and timestamp was found for this district."
            ),
        )

    valid_time, record, value = max(candidates, key=lambda item: item[0])

    station = RiverStation(
        name=str(record["Station"]).strip(),
        river=(str(record["River"]).strip() or None) if record.get("River") else None,
        district=str(record["District"]).strip(),
        latitude=float(record["Latitude"]),
        longitude=float(record["Longitude"]),
    )
    # NWDP gives a source-local timestamp without a timezone. Keep the station
    # and raw timestamp, but withhold its level because its age cannot be known.
    return EnvironmentalReading(
        status="unverified",
        value=None,
        unit=None,
        source=source,
        source_url=NWDP_SOURCE_URL,
        valid_time=str(record["Data Acquisition Time"]).strip(),
        time_zone=None,
        retrieved_at=datetime.now(timezone.utc).isoformat(),
        station=station,
        note=(
            "CWC station found, but NWDP does not include a timezone with its timestamp. "
            "The level is withheld because its age cannot be verified."
        ),
    )


def get_environmental_data(district_id: str) -> EnvironmentalDataResponse:
    district_name = DISTRICT_NAMES.get(district_id)
    if district_name is None:
        raise UnknownDistrict
    point, geometry = _get_point(district_id)
    precipitation = _get_precipitation(point.latitude, point.longitude)
    river_level = _get_river_level(district_name, geometry)
    return EnvironmentalDataResponse(
        district_id=district_id,
        district_name=district_name,
        representative_point=point,
        precipitation=precipitation,
        river_level=river_level,
    )
