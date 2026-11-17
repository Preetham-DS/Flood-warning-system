from typing import Literal

from pydantic import BaseModel, Field

RiskCategory = Literal["Low", "Medium", "High"]


class StrictModel(BaseModel):
    class Config:
        extra = "forbid"


class PredictionRequest(StrictModel):
    case_id: str = Field(min_length=1)


class PlaceInput(StrictModel):
    id: str = Field(min_length=1)
    name: str = Field(min_length=1)
    geographic_level: Literal["district"]


class RainfallInput(StrictModel):
    value: float = Field(ge=0)
    unit: Literal["mm"]
    window: Literal["previous_24h"]


class RiverLevelInput(StrictModel):
    value: float = Field(ge=0)
    unit: Literal["m"]
    measurement: Literal["instantaneous"]


class PredictionInput(StrictModel):
    place: PlaceInput
    observed_at: str
    rainfall: RainfallInput
    river_level: RiverLevelInput


class GuidancePlaceholder(StrictModel):
    status: Literal["source_required"]
    message: str


class PredictionResponse(StrictModel):
    place: PlaceInput
    observed_at: str
    risk_category: RiskCategory
    data_status: Literal["synthetic_demo"] = "synthetic_demo"
    prediction_status: Literal["experimental"] = "experimental"
    operational_use: Literal[False] = False
    rule_set: str
    guidance: GuidancePlaceholder


EnvironmentalStatus = Literal["available", "stale", "unavailable", "unverified", "error"]


class RepresentativePoint(StrictModel):
    latitude: float
    longitude: float
    method: Literal["point_on_surface_scanline"]
    geography_source: str
    geography_version: str
    source_feature_name: str
    crosswalk_note: str | None = None


class RiverStation(StrictModel):
    name: str
    river: str | None = None
    district: str
    latitude: float
    longitude: float


class EnvironmentalReading(StrictModel):
    status: EnvironmentalStatus
    value: float | None = None
    unit: str | None = None
    source: str
    source_url: str
    valid_time: str | None = None
    time_zone: str | None = None
    retrieved_at: str
    station: RiverStation | None = None
    note: str | None = None


class EnvironmentalDataResponse(StrictModel):
    district_id: str
    district_name: str
    representative_point: RepresentativePoint
    precipitation_kind: Literal["model_estimate"] = "model_estimate"
    precipitation: EnvironmentalReading
    river_level_kind: Literal["station_observation"] = "station_observation"
    river_level: EnvironmentalReading


class SeverityPredictionRequest(StrictModel):
    # Raw feature values matching the INDOFLOODS training columns.
    features: dict[str, object]
    threshold: float = Field(default=0.35, gt=0, lt=1)


class SeverityPredictionResponse(StrictModel):
    predicted_class: Literal[0, 1]
    predicted_severity: Literal["Flood", "Severe Flood"]
    flood_probability: float
    severe_flood_probability: float
    threshold: float
    model_status: Literal["experimental"]
    scope: str
    operational_use: Literal[False] = False
