from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import os
from contextlib import asynccontextmanager

from app.auth import initialize_auth_database, router as auth_router
from app.contracts import EnvironmentalDataResponse, PredictionRequest, PredictionResponse
from app.demo_pipeline import predict_demo
from app.environmental_data import (
    DistrictGeometryError,
    UnknownDistrict,
    get_environmental_data,
)
from app.fixture_store import FIXTURE_ERROR_DETAIL, FixtureDataError, load_fixture_case

@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_auth_database()
    yield


app = FastAPI(title="Flood Warning Backend", version="0.1.0", lifespan=lifespan)
allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:8080,http://127.0.0.1:8080",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Accept", "Content-Type", "X-CSRF-Token"],
)

app.include_router(auth_router)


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
