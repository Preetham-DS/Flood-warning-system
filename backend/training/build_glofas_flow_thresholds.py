"""Build monthly GloFAS flow thresholds for the district map points.

This stores only derived q75/q90 statistics, not the historical source series.
Run from the repository root with backend/.venv's Python.
"""

from __future__ import annotations

import argparse
import json
import math
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.environmental_data import DISTRICT_NAMES, get_district_representative_point

API_URL = "https://flood-api.open-meteo.com/v1/flood"
SOURCE_URL = "https://open-meteo.com/en/docs/flood-api"
START_DATE = "1984-01-01"
END_DATE = "2022-07-31"
CHUNK_SIZE = 31
MIN_MONTHLY_SAMPLES = 200
OUTPUT_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "glofas-monthly-flow-thresholds.json"
)


def _percentile(values: list[float], probability: float) -> float:
    ordered = sorted(values)
    position = (len(ordered) - 1) * probability
    lower = math.floor(position)
    upper = math.ceil(position)
    if lower == upper:
        return ordered[lower]
    fraction = position - lower
    return ordered[lower] + (ordered[upper] - ordered[lower]) * fraction


def _request_history(points: list[tuple[str, float, float]]) -> list[dict[str, Any]]:
    params = {
        "latitude": ",".join(f"{latitude:.7f}" for _, latitude, _ in points),
        "longitude": ",".join(f"{longitude:.7f}" for _, _, longitude in points),
        "daily": "river_discharge",
        "start_date": START_DATE,
        "end_date": END_DATE,
        "timezone": "GMT",
        "models": "seamless_v4",
        "cell_selection": "nearest",
    }
    request = Request(
        f"{API_URL}?{urlencode(params)}",
        headers={
            "Accept": "application/json",
            "User-Agent": "KarnatakaFloodResearch/1.0",
        },
    )
    with urlopen(request, timeout=90) as response:
        payload = json.load(response)
    records = payload if isinstance(payload, list) else [payload]
    if len(records) != len(points):
        raise RuntimeError(
            f"GloFAS returned {len(records)} locations for {len(points)} requests."
        )
    return records


def build_thresholds() -> dict[str, Any]:
    district_points: dict[str, tuple[str, float, float, str]] = {}
    for district_id in DISTRICT_NAMES:
        name, point = get_district_representative_point(district_id)
        district_points[district_id] = (
            name,
            point.latitude,
            point.longitude,
            point.source_feature_name,
        )

    entries: dict[str, Any] = {}
    district_ids = list(district_points)
    for offset in range(0, len(district_ids), CHUNK_SIZE):
        batch_ids = district_ids[offset : offset + CHUNK_SIZE]
        points = [
            (district_id, district_points[district_id][1], district_points[district_id][2])
            for district_id in batch_ids
        ]
        records = _request_history(points)
        for district_id, record in zip(batch_ids, records, strict=True):
            daily = record.get("daily")
            dates = daily.get("time") if isinstance(daily, dict) else None
            flows = daily.get("river_discharge") if isinstance(daily, dict) else None
            if not isinstance(dates, list) or not isinstance(flows, list) or len(dates) != len(flows):
                raise RuntimeError(f"GloFAS historical schema is invalid for {district_id}.")

            values_by_month: dict[str, list[float]] = defaultdict(list)
            for date_value, raw_value in zip(dates, flows, strict=True):
                if not isinstance(date_value, str) or raw_value is None:
                    continue
                try:
                    month = datetime.strptime(date_value, "%Y-%m-%d").strftime("%m")
                    value = float(raw_value)
                except (TypeError, ValueError):
                    continue
                if math.isfinite(value) and value >= 0:
                    values_by_month[month].append(value)

            name, latitude, longitude, feature_name = district_points[district_id]
            month_thresholds: dict[str, Any] = {}
            for month in (f"{number:02d}" for number in range(1, 13)):
                samples = values_by_month.get(month, [])
                q75 = _percentile(samples, 0.75) if len(samples) >= MIN_MONTHLY_SAMPLES else None
                q90 = _percentile(samples, 0.90) if len(samples) >= MIN_MONTHLY_SAMPLES else None
                # Tied percentiles remain usable: the classifier will use only
                # Normal and High for that month rather than inventing Medium.
                usable = q75 is not None and q90 is not None and q75 >= 0 and q90 >= q75
                month_thresholds[month] = {
                    "sample_count": len(samples),
                    "q75_m3_s": round(q75, 6) if usable else None,
                    "q90_m3_s": round(q90, 6) if usable else None,
                }

            entries[district_id] = {
                "district_name": name,
                "source_feature_name": feature_name,
                "requested_point": {"latitude": latitude, "longitude": longitude},
                "grid_point": {
                    "latitude": record.get("latitude"),
                    "longitude": record.get("longitude"),
                },
                "months": month_thresholds,
            }

    return {
        "schema_version": 1,
        "source": "Open-Meteo Flood API / Copernicus GloFAS v4 seamless",
        "source_url": SOURCE_URL,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "historical_period": {"start": START_DATE, "end": END_DATE},
        "threshold_method": (
            "Per district representative-point grid cell and calendar month: "
            "Normal < q75; Medium >= q75 and < q90; High >= q90. "
            f"At least {MIN_MONTHLY_SAMPLES} valid historical daily values are required."
        ),
        "districts": entries,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path, default=OUTPUT_PATH)
    args = parser.parse_args()
    result = build_thresholds()
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    supported = sum(
        any(month["q75_m3_s"] is not None for month in district["months"].values())
        for district in result["districts"].values()
    )
    print(f"Wrote {args.output}; {supported}/{len(result['districts'])} districts have at least one classifiable month.")


if __name__ == "__main__":
    main()
