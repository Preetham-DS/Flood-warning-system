
"""Experimental INDOFLOODS severity model inference."""
from __future__ import annotations

from pathlib import Path
from typing import Any

import joblib
import pandas as pd

MODEL_PATH = (
    Path(__file__).resolve().parents[1]
    / "models"
    / "flood_severity_random_forest_28features.joblib"
)

# Must match the feature names used to train the 28-feature model.
FEATURE_COLUMNS = [
    "event_year",
    "event_month",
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

_model: Any | None = None


def load_severity_model() -> Any:
    global _model

    if _model is None:
        if not MODEL_PATH.is_file():
            raise FileNotFoundError(
                "The 28-feature severity model is missing. Expected it at: "
                f"{MODEL_PATH}"
            )

        _model = joblib.load(MODEL_PATH)

        model_features = list(_model.feature_names_in_)
        if model_features != FEATURE_COLUMNS:
            _model = None
            raise ValueError(
                "The model's feature names or order do not match "
                "FEATURE_COLUMNS. Check the training notebook."
            )

    return _model


def predict_severity(
    features: dict[str, Any],
    threshold: float = 0.35,
) -> dict[str, Any]:
    if not 0.0 <= threshold <= 1.0:
        raise ValueError("Threshold must be between 0 and 1.")

    missing = [
        column for column in FEATURE_COLUMNS
        if column not in features
    ]
    extra = [
        column for column in features
        if column not in FEATURE_COLUMNS
    ]

    if missing or extra:
        details = []
        if missing:
            details.append(f"Missing features: {', '.join(missing)}")
        if extra:
            details.append(f"Unexpected features: {', '.join(extra)}")
        raise ValueError("; ".join(details))

    frame = pd.DataFrame(
        [{column: features[column] for column in FEATURE_COLUMNS}],
        columns=FEATURE_COLUMNS,
    )

    model = load_severity_model()
    probabilities = model.predict_proba(frame)[0]
    classes = list(model.named_steps["classifier"].classes_)

    probability_by_class = {
        int(label): float(probability)
        for label, probability in zip(classes, probabilities)
    }

    severe_probability = probability_by_class.get(1, 0.0)
    predicted_class = (
        1 if severe_probability >= threshold else 0
    )

    return {
        "predicted_class": predicted_class,
        "predicted_severity": (
            "Severe Flood" if predicted_class == 1 else "Flood"
        ),
        "flood_probability": round(
            probability_by_class.get(0, 0.0), 6
        ),
        "severe_flood_probability": round(
            severe_probability, 6
        ),
        "threshold": threshold,
        "model_status": "experimental",
        "scope": (
            "severity among recorded flood events; "
            "not flood-occurrence prediction"
        ),
        "operational_use": False,
    }
