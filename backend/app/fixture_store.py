import json
from pathlib import Path
from typing import Any

from pydantic import ValidationError

from app.contracts import PredictionInput

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "data" / "synthetic-fixture.json"
FIXTURE_ERROR_DETAIL = "The server-owned synthetic fixture is unavailable or invalid."


class FixtureDataError(Exception):
    """Raised when the server-owned synthetic fixture cannot be used safely."""


def _validate_fixture_structure(fixture: Any) -> list[dict[str, Any]]:
    if not isinstance(fixture, dict):
        raise FixtureDataError(FIXTURE_ERROR_DETAIL)

    metadata = fixture.get("metadata")
    cases = fixture.get("cases")
    if (
        not isinstance(metadata, dict)
        or metadata.get("data_status") != "synthetic_demo"
        or not isinstance(cases, list)
    ):
        raise FixtureDataError(FIXTURE_ERROR_DETAIL)

    case_ids: set[str] = set()
    for case in cases:
        if (
            not isinstance(case, dict)
            or not isinstance(case.get("case_id"), str)
            or not case["case_id"].strip()
            or not isinstance(case.get("request"), dict)
            or case["case_id"] in case_ids
        ):
            raise FixtureDataError(FIXTURE_ERROR_DETAIL)
        case_ids.add(case["case_id"])

    return cases


def load_fixture_case(case_id: str) -> PredictionInput | None:
    try:
        fixture = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError, RecursionError) as error:
        raise FixtureDataError(FIXTURE_ERROR_DETAIL) from error

    cases = _validate_fixture_structure(fixture)
    for case in cases:
        if case["case_id"] == case_id:
            try:
                return PredictionInput(**case["request"])
            except (TypeError, ValidationError) as error:
                raise FixtureDataError(FIXTURE_ERROR_DETAIL) from error

    return None
