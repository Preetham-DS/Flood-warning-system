"""In-memory historical replay service for the experimental high-flow proxy."""

from __future__ import annotations

from datetime import date, timedelta
from functools import lru_cache
from threading import RLock
from typing import Any

import pandas as pd

from training.high_flow_proxy import (
    DEFAULT_STATIONS,
    HORIZON_DAYS,
    NUMERIC_FEATURES,
    TRAIN_END_DEFAULT,
    build_daily_series,
    build_examples,
    fetch_station_records,
    fit_classifier,
)


class UnknownPilotStation(ValueError):
    pass


class ReplayCaseUnavailable(ValueError):
    pass


_snapshot_lock = RLock()


@lru_cache(maxsize=1)
def _load_replay_snapshot() -> tuple[Any, pd.DataFrame, dict[str, Any]]:
    records, source = fetch_station_records(list(DEFAULT_STATIONS))
    series, _quality = build_daily_series(records, list(DEFAULT_STATIONS))
    latest_observation_dates = {
        station: max(observations).isoformat()
        for station, observations in series.items()
        if observations
    }
    source["last_observation_date_by_station"] = latest_observation_dates
    examples, _thresholds, _coverage = build_examples(
        series,
        list(DEFAULT_STATIONS),
        TRAIN_END_DEFAULT,
    )
    train_rows = [
        row
        for row in examples
        if date.fromisoformat(row["origin_date"]) + timedelta(days=HORIZON_DAYS)
        <= TRAIN_END_DEFAULT
    ]
    test_rows = [
        row for row in examples if date.fromisoformat(row["origin_date"]) > TRAIN_END_DEFAULT
    ]
    if not train_rows or not test_rows:
        raise RuntimeError("The source did not provide complete train and replay periods.")

    train_frame = pd.DataFrame(train_rows)
    test_frame = pd.DataFrame(test_rows)
    if train_frame["target_high_flow_proxy"].nunique() < 2:
        raise RuntimeError("The source training period contains only one target class.")

    model = fit_classifier(train_frame)
    return model, test_frame, source


def pilot_station_catalog() -> dict[str, Any]:
    return {
        "stations": list(DEFAULT_STATIONS),
        "training_data_through": TRAIN_END_DEFAULT.isoformat(),
        "first_replay_year": TRAIN_END_DEFAULT.year + 1,
        "forecast_horizon_days": HORIZON_DAYS,
        "target_is_flood_occurrence": False,
        "operational_use": False,
    }


def predict_historical_replay(station: str, origin_date: date) -> dict[str, Any]:
    if station not in DEFAULT_STATIONS:
        raise UnknownPilotStation("Select one of the supported pilot gauges.")
    if origin_date <= TRAIN_END_DEFAULT:
        raise ReplayCaseUnavailable("Replay dates must be after the training period.")

    with _snapshot_lock:
        model, test_frame, source = _load_replay_snapshot()
    matches = test_frame.loc[
        (test_frame["station"] == station)
        & (test_frame["origin_date"] == origin_date.isoformat())
    ]
    if len(matches) != 1:
        raise ReplayCaseUnavailable(
            "No complete held-out replay exists for that gauge and date. "
            "The case needs seven prior and three following complete daily observations."
        )

    sample = matches.iloc[[0]]
    features = list(NUMERIC_FEATURES) + ["station"]
    model_score = float(model.predict_proba(sample[features])[:, 1][0])
    actual_proxy = bool(sample["target_high_flow_proxy"].iloc[0])
    threshold = 0.5
    return {
        "status": "historical_replay",
        "station": station,
        "forecast_origin_date": origin_date.isoformat(),
        "forecast_window_start": (origin_date + timedelta(days=1)).isoformat(),
        "forecast_window_end": (origin_date + timedelta(days=HORIZON_DAYS)).isoformat(),
        "forecast_horizon_days": HORIZON_DAYS,
        "model_score": model_score,
        "classification_threshold": threshold,
        "predicted_high_flow_proxy": model_score >= threshold,
        "observed_high_flow_proxy_in_following_window": actual_proxy,
        "source_last_observation_date": source.get("last_observation_date_by_station", {}).get(station),
        "target_is_flood_occurrence": False,
        "operational_use": False,
        "source_retrieved_at": source.get("retrieved_at_utc"),
    }
