
"""Prepare explicitly sourced static features for severity inference.

This module does not invent event-specific rainfall features and does not
claim that the nearest historical gauge represents a district's catchment.
"""
from __future__ import annotations

from datetime import date
from typing import Any

from app.gauge_lookup import find_nearest_karnataka_gauge


STATIC_FEATURE_COLUMNS = [
    "indo_latitude",
    "indo_longitude",
    "Drainage Area",
    "Catchment Relief",
    "Stream Order",
    "Maximal Flow Length",
    "Downvalley Length",
    "Catchment Length",
    "Catchment Perimeter",
    "Sinuosity Index",
    "Form Factor",
    "Relief Ratio",
    "Circularity Ratio",
    "Drainage Density",
    "Annual Mean Temperature",
    "Annual Precipitation",
    "Precipitation Seasonality",
    "Population Density",
    "Road Density",
    "Urban percentage",
    "indo_state",
    "indo_basin",
    "KoppenGeiger Climate Type",
    "Land cover",
    "Soil type",
    "lithology type",
]


def prepare_historical_static_features(
    latitude: float,
    longitude: float,
    event_date: date,
) -> dict[str, Any]:
    """Return sourced static features plus an explicit event year and month.

    The caller must separately establish that the selected gauge is
    hydrologically appropriate for the location.
    """
    gauge = find_nearest_karnataka_gauge(latitude, longitude)
    static = gauge["static_features"]

    features: dict[str, Any] = {
        column: static.get(column)
        for column in STATIC_FEATURE_COLUMNS
    }
    features["event_year"] = event_date.year
    features["event_month"] = event_date.month

    return {
        "features": features,
        "gauge_id": gauge["gauge_id"],
        "distance_km": gauge["distance_km"],
        "status": "historical_static_features_only",
        "note": (
            "Static features come from a historical gauge record. "
            "The nearest gauge may not represent the selected district's "
            "catchment. T1d-T10d must be supplied separately from a "
            "verified, compatible source before model inference."
        ),
    }
