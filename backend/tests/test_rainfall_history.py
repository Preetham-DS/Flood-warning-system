import math
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from fastapi import HTTPException

from app.main import get_rainfall_history
from app.rainfall_history import summarize_past_rainfall


class RainfallHistorySummaryTests(unittest.TestCase):
    def test_uses_timestamp_windows_and_excludes_forecast(self):
        retrieved_at = datetime(2025, 1, 8, 12, tzinfo=timezone.utc)
        offsets_and_values = [
            (-168, 1),
            (-72, 2),
            (-24, 4),
            (-24 - (1 / 3600), 16),
            (0, 8),
            (1, 100),
        ]
        times = [
            (retrieved_at + timedelta(hours=offset)).isoformat()
            for offset, _ in offsets_and_values
        ]
        values = [value for _, value in offsets_and_values]

        summary, records = summarize_past_rainfall(times, values, retrieved_at)

        self.assertEqual(summary["last_24_hours_mm"], 12)
        self.assertEqual(summary["last_72_hours_mm"], 30)
        self.assertEqual(summary["last_7_days_mm"], 31)
        self.assertEqual(summary["hours_available"], {
            "last_24_hours": 2,
            "last_72_hours": 4,
            "last_7_days": 5,
        })
        self.assertEqual(len(records), 5)
        self.assertNotIn(100, [record["rainfall_mm"] for record in records])

    def test_missing_invalid_values_and_timestamps_are_not_zero_readings(self):
        retrieved_at = datetime(2025, 1, 8, 12, tzinfo=timezone.utc)
        times = [
            retrieved_at.isoformat(),
            retrieved_at.isoformat(),
            retrieved_at.isoformat(),
            retrieved_at.isoformat(),
            retrieved_at.isoformat(),
            retrieved_at.isoformat(),
            "not-a-timestamp",
        ]
        values = [None, -1, math.nan, math.inf, True, "3", 99]

        summary, records = summarize_past_rainfall(times, values, retrieved_at)

        self.assertEqual(summary["last_24_hours_mm"], 0)
        self.assertEqual(summary["hours_available"]["last_24_hours"], 0)
        self.assertEqual(records, [])

    def test_inclusive_window_boundaries(self):
        retrieved_at = datetime(2025, 1, 8, 12, tzinfo=timezone.utc)
        times = [
            (retrieved_at - timedelta(hours=24)).isoformat(),
            (retrieved_at - timedelta(hours=24, microseconds=1)).isoformat(),
            retrieved_at.isoformat(),
        ]

        summary, _ = summarize_past_rainfall(times, [2, 100, 3], retrieved_at)

        self.assertEqual(summary["last_24_hours_mm"], 5)
        self.assertEqual(summary["hours_available"]["last_24_hours"], 2)


class RainfallHistoryProviderErrorTests(unittest.TestCase):
    def test_provider_failure_returns_stable_503_without_internal_details(self):
        environmental = SimpleNamespace(
            representative_point=SimpleNamespace(latitude=12.0, longitude=77.0)
        )
        with (
            patch("app.main.get_environmental_data", return_value=environmental),
            patch("app.main.urlopen", side_effect=OSError("private provider detail")),
        ):
            with self.assertRaises(HTTPException) as caught:
                get_rainfall_history("test-district")

        self.assertEqual(caught.exception.status_code, 503)
        self.assertEqual(
            caught.exception.detail,
            "Could not retrieve rainfall history from Open-Meteo.",
        )
        self.assertNotIn("private provider detail", caught.exception.detail)


if __name__ == "__main__":
    unittest.main()
