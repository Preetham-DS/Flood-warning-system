from datetime import datetime, timedelta, timezone
import math
from typing import Any


def parse_hourly_timestamp(value: Any) -> datetime | None:
    """Parse an Open-Meteo UTC timestamp, which may omit its UTC offset."""
    if not isinstance(value, str):
        return None
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        # The endpoint explicitly requests timezone=UTC.
        parsed = parsed.replace(tzinfo=timezone.utc)
    return parsed.astimezone(timezone.utc)


def summarize_past_rainfall(
    times: list[Any], values: list[Any], retrieved_at: datetime
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Return valid past records and sums for inclusive timestamp windows."""
    if retrieved_at.tzinfo is None or retrieved_at.utcoffset() is None:
        raise ValueError("retrieved_at must be timezone-aware")
    retrieved_at = retrieved_at.astimezone(timezone.utc)

    records: list[dict[str, Any]] = []
    for timestamp, value in zip(times, values):
        observed_at = parse_hourly_timestamp(timestamp)
        if observed_at is None or observed_at > retrieved_at:
            continue
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(value)
            or value < 0
        ):
            continue
        records.append(
            {
                "time": observed_at.isoformat().replace("+00:00", "Z"),
                "rainfall_mm": value,
                "_observed_at": observed_at,
            }
        )

    windows = {
        "last_24_hours": timedelta(hours=24),
        "last_72_hours": timedelta(hours=72),
        "last_7_days": timedelta(hours=168),
    }
    summary: dict[str, Any] = {"hours_available": {}}
    for name, duration in windows.items():
        start = retrieved_at - duration
        window_records = [
            record
            for record in records
            if start <= record["_observed_at"] <= retrieved_at
        ]
        summary[f"{name}_mm"] = round(
            sum(record["rainfall_mm"] for record in window_records), 2
        )
        summary["hours_available"][name] = len(window_records)

    public_records = [
        {key: value for key, value in record.items() if key != "_observed_at"}
        for record in records
    ]
    return summary, public_records
