import os
from contextlib import asynccontextmanager

from app.local_env import load_local_env

load_local_env()

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from datetime import date, datetime, timezone

from app.severity_features import prepare_historical_static_features
from app.gauge_lookup import find_nearest_karnataka_gauge
from app.contracts import (
    EnvironmentalDataResponse, PredictionRequest, PredictionResponse,
    FloodForecastResponse, SeverityPredictionRequest, SeverityPredictionResponse,
)
from app.demo_pipeline import predict_demo
from app.environmental_data import (
    DistrictGeometryError,
    ProviderError,
    UnknownDistrict,
    get_environmental_data,
)
from app.flood_forecast import get_flood_forecast
from app.fixture_store import FIXTURE_ERROR_DETAIL, FixtureDataError, load_fixture_case
from app.severity_model import predict_severity
from app.auth import initialize_auth_database, router as auth_router
from app.community_reports import (
    initialize_community_reports_database,
    router as community_reports_router,
)
from app.notifications import initialize_notifications_database, router as notifications_router
from app.rainfall_history import summarize_past_rainfall
from app.high_flow_replay import (
    ReplayCaseUnavailable,
    UnknownPilotStation,
    pilot_station_catalog,
    predict_historical_replay,
)
from app.official_alerts import SACHETUnavailable, get_official_alerts
from app.contracts import OfficialAlertsResponse
from app.contracts import CwcDistrictForecastResponse
from app.cwc_forecast import CwcForecastUnavailable, get_cwc_district_forecast


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_auth_database()
    initialize_community_reports_database()
    initialize_notifications_database()
    yield


app = FastAPI(title="Flood Warning Backend", version="0.1.0", lifespan=lifespan)

_default_cors_origins = (
    "http://localhost:8080,http://127.0.0.1:8080,"
    "http://localhost:5173,http://127.0.0.1:5173,"
    "http://localhost:8081,http://127.0.0.1:8081"
)


def _parse_cors_origins(configured_origins: str | None) -> list[str]:
    if configured_origins is None:
        configured_origins = _default_cors_origins

    origins = [origin.strip() for origin in configured_origins.split(",") if origin.strip()]
    if "*" in origins:
        raise RuntimeError(
            "CORS_ALLOWED_ORIGINS must use explicit origins; wildcard '*' is not allowed."
        )
    return origins


_cors_origins = _parse_cors_origins(os.getenv("CORS_ALLOWED_ORIGINS"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "X-CSRF-Token"],
)

app.include_router(auth_router)
app.include_router(community_reports_router)
app.include_router(notifications_router)



@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/alerts/official", response_model=OfficialAlertsResponse)
def get_official_flood_alerts(district_id: str | None = Query(default=None)) -> OfficialAlertsResponse:
    """Relay current flood-related Karnataka headlines from NDMA SACHET."""
    try:
        return get_official_alerts(district_id)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Unknown district ID.") from error
    except SACHETUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail="Official alerts are temporarily unavailable. Check NDMA SACHET directly.",
        ) from error


@app.get("/flood-forecast/cwc/{district_id}", response_model=CwcDistrictForecastResponse)
def get_cwc_official_flood_forecast(district_id: str) -> CwcDistrictForecastResponse:
    """Return official CWC station forecasts for a matching Karnataka district."""
    try:
        return get_cwc_district_forecast(district_id)
    except KeyError as error:
        raise HTTPException(status_code=404, detail="Unknown district ID.") from error
    except CwcForecastUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail="The official CWC flood forecast is temporarily unavailable.",
        ) from error


@app.get("/research/high-flow/stations")
def get_high_flow_replay_stations() -> dict:
    """List gauges supported by the non-operational historical replay."""
    return pilot_station_catalog()


@app.get("/research/high-flow/replay")
def get_high_flow_replay(
    station: str = Query(..., min_length=1),
    origin_date: date = Query(...),
) -> dict:
    """Replay a held-out historical high-flow proxy case for one pilot gauge."""
    try:
        return predict_historical_replay(station.strip(), origin_date)
    except UnknownPilotStation as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except ReplayCaseUnavailable as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="Historical replay data or model is temporarily unavailable.",
        ) from error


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


@app.get("/flood-forecast/{district_id}", response_model=FloodForecastResponse)
def get_district_flood_forecast(district_id: str) -> FloodForecastResponse:
    try:
        return get_flood_forecast(district_id)
    except UnknownDistrict as error:
        raise HTTPException(status_code=404, detail="Unknown district ID.") from error
    except (DistrictGeometryError, ProviderError) as error:
        raise HTTPException(
            status_code=503,
            detail="The river-discharge forecast is temporarily unavailable.",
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


@app.post("/severity-predictions", response_model=SeverityPredictionResponse)
def create_severity_prediction(
    request: SeverityPredictionRequest,
) -> SeverityPredictionResponse:
    """Experimental severity classification for an already-recorded flood event.

    This endpoint does not predict whether a flood will occur and is not for
    operational/public-safety warnings.
    """
    try:
        result = predict_severity(request.features, threshold=request.threshold)
    except FileNotFoundError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="Severity model could not generate a prediction. Check model artifact and feature schema.",
        ) from error
    return SeverityPredictionResponse(**result)

@app.get("/gauges/nearest/{district_id}")
def get_nearest_gauge(district_id: str) -> dict:
    """Return the nearest historical Karnataka gauge for a district.

    This is a geographic reference only, not a flood prediction.
    """
    try:
        environmental_data = get_environmental_data(district_id)
    except UnknownDistrict as error:
        raise HTTPException(
            status_code=404,
            detail="Unknown district.",
        ) from error
    except DistrictGeometryError as error:
        raise HTTPException(
            status_code=503,
            detail="District geometry is unavailable.",
        ) from error

    point = environmental_data.representative_point

    try:
        return find_nearest_karnataka_gauge(
            point.latitude,
            point.longitude,
        )
    except (FileNotFoundError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail="Historical gauge lookup is unavailable.",
        ) from error

@app.get("/severity-predictions/auto/{district_id}")
def automatic_severity_prediction(district_id: str) -> dict:
    """Generate an experimental classification using automatically
    retrieved historical gauge features for a selected district.
    This is not a live flood forecast.
    """
    try:
        environmental_data = get_environmental_data(district_id)
    except UnknownDistrict as error:
        raise HTTPException(
            status_code=404, detail="Unknown district ID."
        ) from error
    except DistrictGeometryError as error:
        raise HTTPException(
            status_code=503,
            detail="District location data is unavailable.",
        ) from error

    point = environmental_data.representative_point

    try:
        prepared = prepare_historical_static_features(
            point.latitude,
            point.longitude,
            date.today(),
        )

        result = predict_severity(
            prepared["features"],
            threshold=0.35,
        )
    except FileNotFoundError as error:
        raise HTTPException(
            status_code=503,
            detail="Historical gauge or model data is unavailable.",
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=422, detail=str(error)
        ) from error

    return {
        "district_id": district_id,
        "automation_status": "completed",
        "input_source": "nearest historical Karnataka gauge",
        "gauge_id": prepared["gauge_id"],
        "gauge_distance_km": prepared["distance_km"],
        "historical_feature_status": prepared["status"],
        "current_rainfall": {
            "status": environmental_data.precipitation.status,
            "value": environmental_data.precipitation.value,
            "unit": environmental_data.precipitation.unit,
            "note": environmental_data.precipitation.note,
        },
        "current_river_level": {
            "status": environmental_data.river_level.status,
            "value": environmental_data.river_level.value,
            "unit": environmental_data.river_level.unit,
            "note": environmental_data.river_level.note,
        },
        "prediction": result,
        "limitations": [
            "Experimental historical severity classification only.",
            "Current rainfall and river readings are not model inputs.",
            "The nearest gauge may not represent the district catchment.",
            "The model training data ends in 2020; the current year is outside that period.",
            "Do not use this output for emergency decisions.",
        ],
    }

from urllib.parse import urlencode
from urllib.request import Request, urlopen
import json

@app.get("/rainfall-history/{district_id}")
def get_rainfall_history(district_id: str) -> dict:
    """Fetch recent hourly rainfall estimates for a district."""
    try:
        environmental_data = get_environmental_data(district_id)
    except UnknownDistrict as error:
        raise HTTPException(status_code=404, detail="Unknown district ID.") from error
    except DistrictGeometryError as error:
        raise HTTPException(
            status_code=503,
            detail="District location data is unavailable.",
        ) from error

    point = environmental_data.representative_point

    params = urlencode({
        "latitude": point.latitude,
        "longitude": point.longitude,
        "hourly": "precipitation",
        "past_days": 7,
        "forecast_days": 1,
        "timezone": "UTC",
    })
    url = f"https://api.open-meteo.com/v1/forecast?{params}"
    request = Request(url, headers={"User-Agent": "FloodWatch-demo/0.1"})

    try:
        with urlopen(request, timeout=12) as response:
            payload = json.loads(response.read())
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail="Could not retrieve rainfall history from Open-Meteo.",
        ) from error

    retrieved_at = datetime.now(timezone.utc)
    hourly = payload.get("hourly", {})
    times = hourly.get("time", [])
    rainfall = hourly.get("precipitation", [])

    if not isinstance(times, list) or not isinstance(rainfall, list) or len(times) != len(rainfall):
        raise HTTPException(
            status_code=502,
            detail="Open-Meteo returned an invalid hourly rainfall response.",
        )

    rainfall_summary, records = summarize_past_rainfall(
        times, rainfall, retrieved_at
    )

    return {
        "district_id": district_id,
        "source": "Open-Meteo",
        "measurement_type": "weather-model estimate",
        "unit": "mm per hour",
        "latitude": point.latitude,
        "longitude": point.longitude,
        "records_returned": len(records),
        "rainfall_summary": rainfall_summary,
        "records": records,
        "note": (
            "Hourly rainfall estimates at one representative point, not "
            "station observations or district-wide measurements. Historical "
            "records from this API are estimates and may be revised."
        ),
    }
