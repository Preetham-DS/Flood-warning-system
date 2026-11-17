"""Persistent, user-submitted community observations."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field

from app.auth import (
    UserResponse,
    _connection,
    get_current_user,
    get_optional_current_user,
    validate_csrf_token,
)

router = APIRouter(prefix="/community/reports", tags=["community reports"])
DistrictId = Annotated[str, Field(min_length=2, max_length=80, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
ReportKind = Literal[
    "floodedRoad", "risingWater", "blockedDrainage", "fallenTree",
    "damagedInfra", "peopleNeedHelp", "other",
]


class CommunityReportCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    district_id: DistrictId
    report_type: ReportKind
    area: str = Field(default="", max_length=120)
    description: str = Field(min_length=5, max_length=2000)
    language: Literal["en", "kn"]


class CommunityReportResponse(BaseModel):
    id: int
    district_id: str
    report_type: ReportKind
    area: str
    description: str
    language: Literal["en", "kn"]
    submitted_at: str
    verification_status: Literal["unverified"]
    can_withdraw: bool = False


def initialize_community_reports_database() -> None:
    with _connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS community_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                submitted_by_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                district_id TEXT NOT NULL,
                report_type TEXT NOT NULL,
                area TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL,
                language TEXT NOT NULL CHECK (language IN ('en', 'kn')),
                verification_status TEXT NOT NULL DEFAULT 'unverified'
                    CHECK (verification_status = 'unverified'),
                created_at INTEGER NOT NULL,
                withdrawn_at INTEGER
            );
            CREATE INDEX IF NOT EXISTS community_reports_created_idx
                ON community_reports(created_at DESC, id DESC);
            CREATE INDEX IF NOT EXISTS community_reports_district_idx
                ON community_reports(district_id, created_at DESC);
            """
        )
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(community_reports)")
        }
        if "withdrawn_at" not in columns:
            connection.execute("ALTER TABLE community_reports ADD COLUMN withdrawn_at INTEGER")


def _to_response(row, current_user_id: int | None = None) -> CommunityReportResponse:
    submitted_at = datetime.fromtimestamp(row["created_at"], tz=timezone.utc).isoformat()
    return CommunityReportResponse(
        id=row["id"],
        district_id=row["district_id"],
        report_type=row["report_type"],
        area=row["area"],
        description=row["description"],
        language=row["language"],
        submitted_at=submitted_at,
        verification_status="unverified",
        can_withdraw=current_user_id is not None and row["submitted_by_user_id"] == current_user_id,
    )


@router.get("", response_model=list[CommunityReportResponse])
def list_community_reports(
    limit: int = Query(default=50, ge=1, le=100),
    user: Annotated[UserResponse | None, Depends(get_optional_current_user)] = None,
):
    with _connection() as connection:
        rows = connection.execute(
            """SELECT id, submitted_by_user_id, district_id, report_type, area, description, language,
                      verification_status, created_at
               FROM community_reports WHERE withdrawn_at IS NULL
               ORDER BY created_at DESC, id DESC LIMIT ?""",
            (limit,),
        ).fetchall()
    return [_to_response(row, user.id if user else None) for row in rows]


@router.post("", response_model=CommunityReportResponse, status_code=status.HTTP_201_CREATED)
def create_community_report(
    report: CommunityReportCreate,
    request: Request,
    response: Response,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    validate_csrf_token(request)
    description = report.description.strip()
    if len(description) < 5:
        raise HTTPException(status_code=422, detail="Description must contain at least 5 characters.")
    area = report.area.strip()
    created_at = int(datetime.now(timezone.utc).timestamp())
    with _connection() as connection:
        cursor = connection.execute(
            """INSERT INTO community_reports
               (submitted_by_user_id, district_id, report_type, area, description, language, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (user.id, report.district_id, report.report_type, area, description, report.language, created_at),
        )
        row = connection.execute(
            """SELECT id, submitted_by_user_id, district_id, report_type, area, description, language,
                      verification_status, created_at
               FROM community_reports WHERE id = ?""",
            (cursor.lastrowid,),
        ).fetchone()
    response.status_code = status.HTTP_201_CREATED
    return _to_response(row, user.id)


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def withdraw_community_report(
    report_id: int,
    request: Request,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    validate_csrf_token(request)
    withdrawn_at = int(datetime.now(timezone.utc).timestamp())
    with _connection() as connection:
        cursor = connection.execute(
            """UPDATE community_reports SET withdrawn_at = ?
               WHERE id = ? AND submitted_by_user_id = ? AND withdrawn_at IS NULL""",
            (withdrawn_at, report_id, user.id),
        )
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Community report was not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
