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
