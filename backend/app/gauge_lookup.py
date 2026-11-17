
"""Historical gauge feature lookup.

Nearest-gauge distance is informational only; it does not establish
hydrological representativeness or provide current environmental readings.
"""
from __future__ import annotations

import math
from functools import lru_cache
from pathlib import Path
from typing import Any

import pandas as pd

DATA_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "historical_gauge_features.csv"
)

EARTH_RADIUS_KM = 6371.0


@lru_cache(maxsize=1)
def _load_gauges() -> pd.DataFrame:
    if not DATA_PATH.is_file():
        raise FileNotFoundError(
            f"Historical gauge lookup not found: {DATA_PATH}"
        )

    gauges = pd.read_csv(DATA_PATH)

    required = {
        "GaugeID",
        "indo_state",
        "indo_latitude",
        "indo_longitude",
    }
    missing = required - set(gauges.columns)
    if missing:
        raise ValueError(
            f"Gauge lookup is missing columns: {sorted(missing)}"
        )

    gauges = gauges[
        gauges["indo_state"].astype(str).str.casefold() == "karnataka"
    ].copy()

    if gauges.empty:
        raise ValueError("No Karnataka gauges are available.")

    return gauges


def _distance_km(
    latitude_a: float,
    longitude_a: float,
    latitude_b: float,
    longitude_b: float,
) -> float:
    lat_a = math.radians(latitude_a)
    lat_b = math.radians(latitude_b)
    delta_lat = math.radians(latitude_b - latitude_a)
    delta_lon = math.radians(longitude_b - longitude_a)

    haversine = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat_a)
        * math.cos(lat_b)
        * math.sin(delta_lon / 2) ** 2
    )
    return EARTH_RADIUS_KM * 2 * math.asin(
        math.sqrt(min(1.0, max(0.0, haversine)))
    )


def find_nearest_karnataka_gauge(
    latitude: float,
    longitude: float,
) -> dict[str, Any]:
    """Return the nearest historical Karnataka gauge and its static features."""
    if (
        not math.isfinite(latitude)
        or not math.isfinite(longitude)
        or not -90 <= latitude <= 90
        or not -180 <= longitude <= 180
    ):
        raise ValueError("Invalid latitude or longitude.")

    gauges = _load_gauges().copy()
    gauges["distance_km"] = gauges.apply(
        lambda row: _distance_km(
            latitude,
            longitude,
            float(row["indo_latitude"]),
            float(row["indo_longitude"]),
        ),
        axis=1,
    )

    nearest = gauges.sort_values("distance_km").iloc[0]
    features = {
        key: None if pd.isna(value) else value
        for key, value in nearest.to_dict().items()
        if key != "distance_km"
    }

    return {
        "gauge_id": str(nearest["GaugeID"]),
        "distance_km": round(float(nearest["distance_km"]), 2),
        "static_features": features,
        "status": "historical_reference_only",
        "note": (
            "Nearest gauge by straight-line distance only. This does not "
            "prove catchment representativeness and is not a current reading."
        ),
    }
