import re
from dataclasses import dataclass
from datetime import datetime
from math import isfinite

from app.contracts import PlaceInput, PredictionInput, RiskCategory

# Arbitrary synthetic-demo thresholds only. They are not researched or calibrated
# flood thresholds and must be replaced or reviewed when real data is available.
DEMO_HIGH_RAINFALL_MM = 100.0
DEMO_HIGH_RIVER_LEVEL_M = 4.0
DEMO_MEDIUM_RAINFALL_MM = 40.0
DEMO_MEDIUM_RIVER_LEVEL_M = 2.0
DEMO_RULE_SET = "arbitrary-synthetic-demo-rules-v1"
ISO_TIMESTAMP_WITH_ZONE = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$"
)


@dataclass(frozen=True)
class DemoPrediction:
    place: PlaceInput
    observed_at: str
    risk_category: RiskCategory
    rule_set: str


def predict_demo(request: PredictionInput) -> DemoPrediction:
    observed_at = request.observed_at
    if not ISO_TIMESTAMP_WITH_ZONE.fullmatch(observed_at):
        raise ValueError("observed_at must be a timezone-aware ISO 8601 timestamp string.")
    try:
        parsed_observed_at = datetime.fromisoformat(
            observed_at[:-1] + "+00:00" if observed_at.endswith("Z") else observed_at
        )
    except ValueError as error:
        raise ValueError(
            "observed_at must be a valid timezone-aware ISO 8601 timestamp."
        ) from error
    if parsed_observed_at.tzinfo is None or parsed_observed_at.utcoffset() is None:
        raise ValueError("observed_at must be a timezone-aware ISO 8601 timestamp.")

    place_id = request.place.id.strip()
    place_name = request.place.name.strip()
    if not place_id or not place_name:
        raise ValueError("Place id and name must not be blank.")

    rainfall_mm = request.rainfall.value
    river_level_m = request.river_level.value
    if not isfinite(rainfall_mm) or not isfinite(river_level_m):
        raise ValueError("Rainfall and river level must be finite numbers.")

    # High takes precedence when either demo threshold is reached.
    if rainfall_mm >= DEMO_HIGH_RAINFALL_MM or river_level_m >= DEMO_HIGH_RIVER_LEVEL_M:
        risk_category: RiskCategory = "High"
    elif (
        rainfall_mm >= DEMO_MEDIUM_RAINFALL_MM
        or river_level_m >= DEMO_MEDIUM_RIVER_LEVEL_M
    ):
        risk_category = "Medium"
    else:
        risk_category = "Low"

    normalized_place = PlaceInput(
        id=place_id,
        name=place_name,
        geographic_level=request.place.geographic_level,
    )
    return DemoPrediction(
        place=normalized_place,
        observed_at=parsed_observed_at.isoformat(),
        risk_category=risk_category,
        rule_set=DEMO_RULE_SET,
    )
