from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.contracts import EnvironmentalDataResponse, PredictionRequest, PredictionResponse
from app.demo_pipeline import predict_demo
from app.environmental_data import (
    DistrictGeometryError,
    UnknownDistrict,
    get_environmental_data,
)
from app.fixture_store import FIXTURE_ERROR_DETAIL, FixtureDataError, load_fixture_case

app = FastAPI(title="Flood Warning Backend", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["Accept"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/environment/{district_id}", response_model=EnvironmentalDataResponse)
def get_environment(district_id: str) -> EnvironmentalDataResponse:
    try:
        return get_environmental_data(district_id)
    except UnknownDistrict as error:
        raise HTTPException(status_code=404, detail="Unknown district ID.") from error
    except DistrictGeometryError as error:
        raise HTTPException(
            status_code=503,
            detail="District representative-point data is unavailable or invalid.",
        ) from error


@app.post("/predictions", response_model=PredictionResponse)
def create_prediction(request: PredictionRequest) -> PredictionResponse:
    try:
        fixture_input = load_fixture_case(request.case_id)
    except FixtureDataError as error:
        raise HTTPException(status_code=503, detail=FIXTURE_ERROR_DETAIL) from error

    if fixture_input is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown synthetic fixture case_id: {request.case_id}",
        )

    try:
        result = predict_demo(fixture_input)
    except ValueError as error:
        # A fixture that fails pipeline validation is a server-side fixture problem,
        # not a client-supplied prediction error.
        raise HTTPException(status_code=503, detail=FIXTURE_ERROR_DETAIL) from error

    return PredictionResponse(
        place=result.place,
        observed_at=result.observed_at,
        risk_category=result.risk_category,
        data_status="synthetic_demo",
        rule_set=result.rule_set,
        guidance={
            "status": "source_required",
            "message": (
                "Consult official local authorities for current emergency and safe-area "
                "guidance. This demo has no verified locations or emergency contacts."
            ),
        },
    )
