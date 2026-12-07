"""Experimental GloFAS river-discharge forecasts for a selected district point."""

from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlencode

from app.contracts import (
    DailyRiverDischargeForecast,
    FloodForecastResponse,
    ForecastGridPoint,
)
from app.environmental_data import (
    ProviderError,
    _read_json,
    get_district_representative_point,
)

FLOOD_API_URL = "https://flood-api.open-meteo.com/v1/flood"
FLOOD_API_DOCS = "https://open-meteo.com/en/docs/flood-api"
FORECAST_HORIZON_DAYS = 7
FLOW_THRESHOLDS_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "glofas-monthly-flow-thresholds.json"
)


@lru_cache(maxsize=1)
def _load_flow_thresholds() -> dict:
    try:
        payload = json.loads(FLOW_THRESHOLDS_PATH.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError):
        return {}
    districts = payload.get("districts") if isinstance(payload, dict) else None
    return districts if isinstance(districts, dict) else {}


def _monthly_thresholds(
    district_id: str,
    month: int,
    grid_latitude: float,
    grid_longitude: float,
) -> tuple[float, float] | None:
    entry = _load_flow_thresholds().get(district_id)
    if not isinstance(entry, dict):
        return None
    grid = entry.get("grid_point")
    if not isinstance(grid, dict):
        return None
    try:
        baseline_latitude = float(grid["latitude"])
        baseline_longitude = float(grid["longitude"])
    except (KeyError, TypeError, ValueError):
        return None
    if (
        abs(baseline_latitude - grid_latitude) > 0.001
        or abs(baseline_longitude - grid_longitude) > 0.001
    ):
        return None
    months = entry.get("months")
    values = months.get(f"{month:02d}") if isinstance(months, dict) else None
    if not isinstance(values, dict):
        return None
    try:
        q75 = float(values["q75_m3_s"])
        q90 = float(values["q90_m3_s"])
        sample_count = int(values["sample_count"])
    except (KeyError, TypeError, ValueError):
        return None
    if (
        sample_count < 200
        or not math.isfinite(q75)
        or not math.isfinite(q90)
        or q75 < 0
        or q90 < q75
    ):
        return None
    return q75, q90


def _finite_nonnegative(value: object) -> float | None:
    if value is None:
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(parsed) or parsed < 0:
        return None
    return parsed


def get_flood_forecast(district_id: str) -> FloodForecastResponse:
    district_name, point = get_district_representative_point(district_id)
    query = urlencode(
        {
            "latitude": f"{point.latitude:.7f}",
            "longitude": f"{point.longitude:.7f}",
            "daily": "river_discharge_mean,river_discharge_p25,river_discharge_p75",
            "forecast_days": FORECAST_HORIZON_DAYS,
            "past_days": 0,
            "timezone": "GMT",
            "models": "seamless_v4",
            "cell_selection": "nearest",
        }
    )
    payload = _read_json(f"{FLOOD_API_URL}?{query}")
    if payload.get("error"):
        raise ProviderError

    daily = payload.get("daily")
    if not isinstance(daily, dict):
        raise ProviderError
    dates = daily.get("time")
    expected = daily.get("river_discharge_mean")
    p25 = daily.get("river_discharge_p25")
    p75 = daily.get("river_discharge_p75")
    if (
        not isinstance(dates, list)
        or not isinstance(expected, list)
        or not isinstance(p25, list)
        or not isinstance(p75, list)
        or not dates
        or len(dates) != len(expected)
        or len(dates) != len(p25)
        or len(dates) != len(p75)
    ):
        raise ProviderError

    forecast_days: list[DailyRiverDischargeForecast] = []
    for day, mean, lower, upper in zip(dates, expected, p25, p75, strict=True):
        if not isinstance(day, str):
            raise ProviderError
        try:
            date_value = datetime.strptime(day, "%Y-%m-%d").date()
        except ValueError as error:
            raise ProviderError from error
        forecast_days.append(
            DailyRiverDischargeForecast(
                date=date_value.isoformat(),
                expected_m3_s=_finite_nonnegative(mean),
                p25_m3_s=_finite_nonnegative(lower),
                p75_m3_s=_finite_nonnegative(upper),
            )
        )

    grid_latitude = _finite_nonnegative(payload.get("latitude"))
    grid_longitude_raw = payload.get("longitude")
    try:
        grid_longitude = float(grid_longitude_raw)
    except (TypeError, ValueError) as error:
        raise ProviderError from error
    if grid_latitude is None or not math.isfinite(grid_longitude):
        raise ProviderError

    classified_days: list[DailyRiverDischargeForecast] = []
    for day in forecast_days:
        thresholds = _monthly_thresholds(
            district_id,
            datetime.strptime(day.date, "%Y-%m-%d").month,
            grid_latitude,
            grid_longitude,
        )
        if thresholds is None or day.expected_m3_s is None:
            classified_days.append(day.model_copy(update={"flow_condition": "unavailable"}))
            continue
        q75, q90 = thresholds
        if q90 == q75:
            condition = "high" if day.expected_m3_s > q90 else "normal"
        elif day.expected_m3_s >= q90:
            condition = "high"
        elif day.expected_m3_s >= q75:
            condition = "medium"
        else:
            condition = "normal"
        classified_days.append(
            day.model_copy(
                update={
                    "flow_condition": condition,
                    "threshold_q75_m3_s": q75,
                    "threshold_q90_m3_s": q90,
                }
            )
        )

    return FloodForecastResponse(
        district_id=district_id,
        district_name=district_name,
        requested_point=point,
        forecast_grid_point=ForecastGridPoint(
            latitude=grid_latitude,
            longitude=grid_longitude,
        ),
        source="Open-Meteo Flood API / Copernicus GloFAS v4",
        source_url=FLOOD_API_DOCS,
        retrieved_at=datetime.now(timezone.utc).isoformat(),
        forecast_days=classified_days,
        note=(
            "Normal, Medium, and High describe expected daily river discharge "
            "relative to the q75/q90 thresholds for the same GloFAS grid cell and "
            "calendar month, calculated from 1984-01 through 2022-07. These are "
            "relative flow classes, not flood probability, district inundation, "
            "official warning levels, or operational advice. The nearest 5 km river "
            "cell may not represent the district's river."
        ),
    )
