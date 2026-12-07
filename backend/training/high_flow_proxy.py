"""Train and evaluate a non-operational high-flow proxy baseline.

This research script predicts whether a gauge's daily maximum discharge will
exceed that gauge's training-period 95th percentile during the next three
complete observed days. The target is a high-flow proxy, not flood occurrence
or a warning level.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


CWC_DATASET_PAGE = (
    "https://nwdp.nwic.gov.in/dataset/"
    "river-discharge-manual-dailly-central-water-commission-cwc"
)
CWC_RESOURCE_ID = "f95150ea-c8fc-4740-8815-d9c34c9d53a3"
CWC_DATASTORE_URL = "https://nwdp.nwic.gov.in/api/3/action/datastore_search"
DEFAULT_STATIONS = (
    "Yadgir",
    "Huvinhedigi",
    "Sadalga (Seasonal)",
    "Saigaon",
    "SANTEGULI",
    "YENNEHOLE",
)
VALUE_FIELD = "Manual Daily River Water Discharge (m3/sec)"
DATE_FIELD = "Data Acquisition Time"
STATION_FIELD = "Station"
TRAIN_END_DEFAULT = date(2018, 12, 31)
QUANTILE = 0.95
HORIZON_DAYS = 3
LOOKBACK_DAYS = 8  # Current day plus the previous seven days.
MIN_TRAIN_DAYS = 365

NUMERIC_FEATURES = (
    "flow_ratio_today",
    "flow_ratio_1d",
    "flow_ratio_3d",
    "flow_ratio_7d",
    "mean_flow_ratio_7d",
    "max_flow_ratio_7d",
    "change_flow_ratio_3d",
    "day_of_year_sin",
    "day_of_year_cos",
)


def parse_measurement(raw: Any) -> float | None:
    if raw is None or str(raw).strip() == "":
        return None
    try:
        value = float(raw)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(value) or value < 0:
        return None
    return value


def parse_timestamp(raw: Any) -> date | None:
    if raw is None:
        return None
    try:
        return datetime.strptime(str(raw).strip(), "%d-%m-%Y %H:%M").date()
    except ValueError:
        return None


def fetch_station_records(stations: list[str]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    records: list[dict[str, Any]] = []
    per_station: dict[str, int] = {}
    retrieved_at = datetime.now(timezone.utc).isoformat(timespec="seconds")

    for station in stations:
        station_records: list[dict[str, Any]] = []
        offset = 0
        total: int | None = None
        while total is None or offset < total:
            query = urlencode(
                {
                    "resource_id": CWC_RESOURCE_ID,
                    "limit": 5000,
                    "offset": offset,
                    "sort": "_id asc",
                    "filters": json.dumps({STATION_FIELD: station}, separators=(",", ":")),
                }
            )
            request = Request(
                f"{CWC_DATASTORE_URL}?{query}",
                headers={"User-Agent": "flood-warning-research-prototype/1.0"},
            )
            try:
                with urlopen(request, timeout=45) as response:
                    payload = json.load(response)
            except (OSError, URLError, json.JSONDecodeError) as exc:
                raise RuntimeError(f"Could not retrieve CWC records for {station}: {exc}") from exc

            if not payload.get("success"):
                raise RuntimeError(f"CWC datastore rejected the query for {station}.")
            result = payload.get("result") or {}
            page = result.get("records") or []
            if total is None:
                total = int(result.get("total", 0))
            station_records.extend(page)
            offset += len(page)
            if not page:
                break

        if total is not None and len(station_records) != total:
            raise RuntimeError(
                f"Incomplete CWC retrieval for {station}: "
                f"received {len(station_records)} of {total} rows."
            )
        per_station[station] = len(station_records)
        records.extend(station_records)

    return records, {
        "mode": "NWDP CKAN datastore API",
        "dataset_page": CWC_DATASET_PAGE,
        "resource_id": CWC_RESOURCE_ID,
        "retrieved_at_utc": retrieved_at,
        "rows_by_requested_station": per_station,
    }


def load_csv_records(path: Path, stations: list[str]) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    try:
        with path.open("r", newline="", encoding="utf-8-sig") as handle:
            reader = csv.DictReader(handle)
            required = {STATION_FIELD, DATE_FIELD, VALUE_FIELD}
            missing = sorted(required - set(reader.fieldnames or []))
            if missing:
                raise RuntimeError(
                    "CSV is missing CWC columns: " + ", ".join(missing)
                )
            wanted = set(stations)
            records = [row for row in reader if (row.get(STATION_FIELD) or "").strip() in wanted]
    except OSError as exc:
        raise RuntimeError(f"Could not read input CSV {path}: {exc}") from exc

    import hashlib

    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return records, {
        "mode": "local CSV",
        "file_name": path.name,
        "sha256": digest.hexdigest(),
        "rows_by_requested_station": dict(Counter(
            (row.get(STATION_FIELD) or "").strip() for row in records
        )),
    }


def build_daily_series(
    records: list[dict[str, Any]], stations: list[str]
) -> tuple[dict[str, dict[date, float]], dict[str, int]]:
    wanted = set(stations)
    daily_values: dict[str, dict[date, list[float]]] = {
        station: defaultdict(list) for station in stations
    }
    quality = Counter()
    for row in records:
        station = (row.get(STATION_FIELD) or "").strip()
        if station not in wanted:
            quality["unrequested_station_rows"] += 1
            continue
        observed_date = parse_timestamp(row.get(DATE_FIELD))
        if observed_date is None:
            quality["invalid_timestamps"] += 1
            continue
        value = parse_measurement(row.get(VALUE_FIELD))
        if value is None:
            quality["invalid_or_negative_discharge"] += 1
            continue
        daily_values[station][observed_date].append(value)

    series: dict[str, dict[date, float]] = {}
    for station, observations in daily_values.items():
        series[station] = {}
        for observed_date, values in observations.items():
            if len(values) > 1:
                quality["extra_same_station_day_records"] += len(values) - 1
            # Use the day's maximum to retain short high-flow peaks in a daily series.
            series[station][observed_date] = max(values)
    return series, dict(quality)


def nearest_rank_quantile(values: list[float], quantile: float) -> float:
    ordered = sorted(values)
    index = max(0, math.ceil(quantile * len(ordered)) - 1)
    return ordered[index]


def build_examples(
    series: dict[str, dict[date, float]],
    stations: list[str],
    train_end: date,
) -> tuple[list[dict[str, Any]], dict[str, float], dict[str, Any]]:
    examples: list[dict[str, Any]] = []
    thresholds: dict[str, float] = {}
    coverage: dict[str, Any] = {}

    for station in stations:
        values_by_day = series.get(station, {})
        dates = sorted(values_by_day)
        training_values = [values_by_day[d] for d in dates if d <= train_end]
        if len(training_values) < MIN_TRAIN_DAYS:
            coverage[station] = {
                "observed_days": len(dates),
                "training_days": len(training_values),
                "included": False,
                "reason": f"fewer than {MIN_TRAIN_DAYS} training days",
            }
            continue

        threshold = nearest_rank_quantile(training_values, QUANTILE)
        if threshold <= 0:
            coverage[station] = {
                "observed_days": len(dates),
                "training_days": len(training_values),
                "included": False,
                "reason": "training-period 95th percentile is not positive",
            }
            continue
        thresholds[station] = threshold
        day_set = set(dates)

        for origin_day in dates:
            # Train examples cannot use test-period outcomes; leave a horizon gap.
            if origin_day <= train_end and origin_day + timedelta(days=HORIZON_DAYS) > train_end:
                continue

            lookback_dates = [origin_day - timedelta(days=delta) for delta in range(LOOKBACK_DAYS)]
            future_dates = [origin_day + timedelta(days=delta) for delta in range(1, HORIZON_DAYS + 1)]
            if not all(day in day_set for day in lookback_dates + future_dates):
                continue

            flow_window = [values_by_day[day] / threshold for day in lookback_dates]
            trailing_seven_day_window = flow_window[:7]
            future_peak = max(values_by_day[day] for day in future_dates)
            day_of_year = origin_day.timetuple().tm_yday
            angle = 2 * math.pi * day_of_year / 365.25
            example = {
                "station": station,
                "origin_date": origin_day.isoformat(),
                "flow_ratio_today": flow_window[0],
                "flow_ratio_1d": flow_window[1],
                "flow_ratio_3d": flow_window[3],
                "flow_ratio_7d": flow_window[7],
                "mean_flow_ratio_7d": sum(trailing_seven_day_window) / 7,
                "max_flow_ratio_7d": max(trailing_seven_day_window),
                "change_flow_ratio_3d": flow_window[0] - flow_window[3],
                "day_of_year_sin": math.sin(angle),
                "day_of_year_cos": math.cos(angle),
                "target_high_flow_proxy": int(future_peak >= threshold),
            }
            examples.append(example)

        coverage[station] = {
            "observed_days": len(dates),
            "training_days": len(training_values),
            "train_q95_m3_per_s": threshold,
            "included": True,
        }

    return examples, thresholds, coverage


def calculate_metrics(y_true: np.ndarray, y_pred: np.ndarray, scores: np.ndarray) -> dict[str, Any]:
    matrix = confusion_matrix(y_true, y_pred, labels=[0, 1])
    result: dict[str, Any] = {
        "cases": int(len(y_true)),
        "positive_cases": int(y_true.sum()),
        "positive_rate": float(y_true.mean()) if len(y_true) else None,
        "accuracy": float(accuracy_score(y_true, y_pred)),
        "balanced_accuracy": float(balanced_accuracy_score(y_true, y_pred)),
        "precision": float(precision_score(y_true, y_pred, zero_division=0)),
        "recall": float(recall_score(y_true, y_pred, zero_division=0)),
        "f1": float(f1_score(y_true, y_pred, zero_division=0)),
        "confusion_matrix_true_rows_predicted_columns_0_1": matrix.tolist(),
        "average_precision": float(average_precision_score(y_true, scores)),
    }
    if len(np.unique(y_true)) == 2:
        result["roc_auc"] = float(roc_auc_score(y_true, scores))
    else:
        result["roc_auc"] = None
    return result


def fit_classifier(train_frame: pd.DataFrame) -> Pipeline:
    """Fit the fixed research baseline from already time-filtered examples."""
    numeric = list(NUMERIC_FEATURES)
    feature_transform = ColumnTransformer(
        [
            ("numeric", StandardScaler(), numeric),
            ("station", OneHotEncoder(handle_unknown="ignore"), ["station"]),
        ]
    )
    classifier = Pipeline(
        [
            ("features", feature_transform),
            (
                "model",
                LogisticRegression(
                    max_iter=2000,
                    class_weight="balanced",
                    random_state=42,
                    solver="liblinear",
                ),
            ),
        ]
    )
    classifier.fit(train_frame[numeric + ["station"]], train_frame["target_high_flow_proxy"].to_numpy(dtype=int))
    return classifier


def evaluate(
    examples: list[dict[str, Any]],
    thresholds: dict[str, float],
    coverage: dict[str, Any],
    quality: dict[str, int],
    source: dict[str, Any],
    train_end: date,
    replay_station: str | None = None,
    replay_origin_date: date | None = None,
) -> dict[str, Any]:
    if (replay_station is None) != (replay_origin_date is None):
        raise RuntimeError("Historical replay requires both a station and an origin date.")

    train_rows = [row for row in examples if date.fromisoformat(row["origin_date"]) + timedelta(days=HORIZON_DAYS) <= train_end]
    test_rows = [row for row in examples if date.fromisoformat(row["origin_date"]) > train_end]
    if not train_rows or not test_rows:
        raise RuntimeError("Not enough complete train/test examples after time and gap filtering.")

    train_frame = pd.DataFrame(train_rows)
    test_frame = pd.DataFrame(test_rows)
    y_train = train_frame["target_high_flow_proxy"].to_numpy(dtype=int)
    y_test = test_frame["target_high_flow_proxy"].to_numpy(dtype=int)
    if len(np.unique(y_train)) < 2:
        raise RuntimeError("Training data contains only one target class; cannot fit the baseline.")

    numeric = list(NUMERIC_FEATURES)
    classifier = fit_classifier(train_frame)
    model_scores = classifier.predict_proba(test_frame[numeric + ["station"]])[:, 1]
    model_predictions = (model_scores >= 0.5).astype(int)

    historical_replay = None
    if replay_station is not None and replay_origin_date is not None:
        replay_mask = (
            (test_frame["station"] == replay_station)
            & (test_frame["origin_date"] == replay_origin_date.isoformat())
        )
        replay_rows = test_frame.loc[replay_mask]
        if len(replay_rows) != 1:
            raise RuntimeError(
                f"No complete held-out replay case for {replay_station} on "
                f"{replay_origin_date.isoformat()}. Choose a test-period date with "
                "seven prior and three following complete daily observations."
            )
        replay_score = float(
            classifier.predict_proba(replay_rows[numeric + ["station"]])[:, 1][0]
        )
        replay_actual = bool(replay_rows["target_high_flow_proxy"].iloc[0])
        historical_replay = {
            "status": "historical_replay",
            "station": replay_station,
            "forecast_origin_date": replay_origin_date.isoformat(),
            "forecast_horizon_days": HORIZON_DAYS,
            "model_score": replay_score,
            "classification_threshold": 0.5,
            "predicted_high_flow_proxy": replay_score >= 0.5,
            "observed_high_flow_proxy_in_following_window": replay_actual,
            "target_is_flood_occurrence": False,
            "operational_use": False,
        }

    persistence_predictions = (test_frame["flow_ratio_today"].to_numpy() >= 1.0).astype(int)
    persistence_scores = test_frame["flow_ratio_today"].to_numpy(dtype=float)
    overall = {
        "logistic_regression_threshold_0_5": calculate_metrics(y_test, model_predictions, model_scores),
        "persistence_baseline_current_flow_at_or_above_training_q95": calculate_metrics(
            y_test, persistence_predictions, persistence_scores
        ),
    }

    per_station: dict[str, Any] = {}
    for station in thresholds:
        mask = test_frame["station"].to_numpy() == station
        if not mask.any():
            per_station[station] = {"test_cases": 0, "train_q95_m3_per_s": thresholds[station]}
            continue
        per_station[station] = {
            "train_q95_m3_per_s": float(thresholds[station]),
            "logistic_regression_threshold_0_5": calculate_metrics(
                y_test[mask], model_predictions[mask], model_scores[mask]
            ),
            "persistence_baseline_current_flow_at_or_above_training_q95": calculate_metrics(
                y_test[mask], persistence_predictions[mask], persistence_scores[mask]
            ),
        }

    train_dates = [row["origin_date"] for row in train_rows]
    test_dates = [row["origin_date"] for row in test_rows]
    report = {
        "status": "experimental_research_only",
        "operational_use": False,
        "data_status": "CWC historical daily discharge from NWDP API or local CSV",
        "target_definition": (
            "1 if any of the next three complete calendar days has daily maximum discharge "
            "at or above that station's training-period 95th percentile; otherwise 0"
        ),
        "target_is_flood_occurrence": False,
        "unit": "m3/s",
        "train_origin_period": {
            "start": min(train_dates),
            "last_origin_date": max(train_dates),
            "label_horizon_end": train_end.isoformat(),
        },
        "test_origin_period": {
            "start": min(test_dates),
            "end": max(test_dates),
        },
        "lookback_days": LOOKBACK_DAYS,
        "forecast_horizon_days": HORIZON_DAYS,
        "forecast_origin": "after the station-day observation is available; this is not an intraday forecast",
        "quantile": QUANTILE,
        "training_examples": len(train_rows),
        "testing_examples": len(test_rows),
        "training_positive_examples": int(y_train.sum()),
        "testing_positive_examples": int(y_test.sum()),
        "model": {
            "type": "LogisticRegression",
            "class_weight": "balanced",
            "classification_threshold": 0.5,
            "features": list(NUMERIC_FEATURES) + ["station one-hot encoding"],
            "rainfall_features_used": False,
        },
        "overall_test_metrics": overall,
        "per_station_test_metrics": per_station,
        "station_data_coverage": coverage,
        "data_quality_counts": quality,
        "source": source,
        "limitations": [
            "The target is an upper-tail discharge proxy, not observed flood occurrence or a CWC warning level.",
            "The model uses discharge history only; it does not use rainfall or weather forecasts.",
            "Evaluation is a single chronological holdout and does not establish operational skill.",
            "It is restricted to the included gauge stations and must not be generalized to every Karnataka district.",
            "Same-day duplicate records are reduced to the daily maximum; incomplete seven-day lookbacks and three-day target windows are excluded.",
            "CWC/NWDP resource metadata labels the license 'Other (Open)'; verify redistribution and deployment terms before publishing or caching data.",
        ],
    }
    if historical_replay is not None:
        report["historical_replay"] = historical_replay
    return report


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--input", type=Path, help="Downloaded CWC Karnataka 2001-2025 CSV")
    source.add_argument("--fetch-api", action="store_true", help="Fetch the selected CWC station series from NWDP")
    parser.add_argument("--stations", nargs="+", default=list(DEFAULT_STATIONS))
    parser.add_argument("--train-end", type=date.fromisoformat, default=TRAIN_END_DEFAULT)
    parser.add_argument(
        "--replay-station",
        help="Optional exact station name for one historical held-out replay",
    )
    parser.add_argument(
        "--replay-origin-date",
        type=date.fromisoformat,
        help="Date of the last station-day observation used for the replay (YYYY-MM-DD)",
    )
    parser.add_argument("--output", type=Path, help="Optional path for a JSON evaluation report")
    args = parser.parse_args()
    if (args.replay_station is None) != (args.replay_origin_date is None):
        parser.error("--replay-station and --replay-origin-date must be provided together")
    return args


def main() -> int:
    args = parse_args()
    stations = list(dict.fromkeys(args.stations))
    try:
        if args.fetch_api:
            records, source = fetch_station_records(stations)
        else:
            records, source = load_csv_records(args.input, stations)
        series, quality = build_daily_series(records, stations)
        examples, thresholds, coverage = build_examples(series, stations, args.train_end)
        report = evaluate(
            examples,
            thresholds,
            coverage,
            quality,
            source,
            args.train_end,
            args.replay_station,
            args.replay_origin_date,
        )
    except (RuntimeError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    serialized = json.dumps(report, indent=2, sort_keys=True)
    if args.output:
        try:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(serialized + "\n", encoding="utf-8")
        except OSError as exc:
            print(f"Could not write report: {exc}", file=sys.stderr)
            return 2
        print(f"Wrote evaluation report to {args.output}")
    print(serialized)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
