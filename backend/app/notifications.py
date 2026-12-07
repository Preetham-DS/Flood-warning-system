"""Opt-in email notification settings and delivery primitives."""
from __future__ import annotations

import os
import logging
import secrets
import smtplib
import time
from email.message import EmailMessage
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

from app.auth import PASSWORD_HASHER, UserResponse, _connection, get_current_user, validate_csrf_token
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from app.environmental_data import DISTRICT_NAMES

router = APIRouter(prefix="/notifications", tags=["notifications"])
logger = logging.getLogger("flood.notifications")


class NotificationPreferencesUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    district_id: str | None = Field(default=None, min_length=2, max_length=80)
    official_alerts: bool = False
    medium_flow: bool = False
    high_flow: bool = False
    consent_to_email: bool = False


class NotificationPreferencesResponse(BaseModel):
    email: str
    email_verified: bool
    district_id: str | None = None
    official_alerts: bool = False
    medium_flow: bool = False
    high_flow: bool = False


class EmailVerificationCode(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(pattern=r"^\d{6}$")


def initialize_notifications_database() -> None:
    with _connection() as connection:
        user_columns = {row["name"] for row in connection.execute("PRAGMA table_info(users)")}
        if "email_verified_at" not in user_columns:
            connection.execute("ALTER TABLE users ADD COLUMN email_verified_at INTEGER")
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS notification_email_codes (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                code_hash TEXT NOT NULL,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL,
                attempts INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS notification_preferences (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                district_id TEXT,
                official_alerts INTEGER NOT NULL DEFAULT 0 CHECK (official_alerts IN (0, 1)),
                medium_flow INTEGER NOT NULL DEFAULT 0 CHECK (medium_flow IN (0, 1)),
                high_flow INTEGER NOT NULL DEFAULT 0 CHECK (high_flow IN (0, 1)),
                consented_at INTEGER,
                updated_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS notification_preferences_district_idx
                ON notification_preferences(district_id);
            CREATE TABLE IF NOT EXISTS notification_deliveries (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                event_key TEXT NOT NULL,
                sent_at INTEGER NOT NULL,
                PRIMARY KEY (user_id, event_key)
            );
            CREATE TABLE IF NOT EXISTS notification_test_email_sends (
                user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                sent_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS notification_flow_state (
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                district_id TEXT NOT NULL,
                forecast_date TEXT NOT NULL,
                condition TEXT NOT NULL CHECK (condition IN ('medium', 'high')),
                updated_at INTEGER NOT NULL,
                PRIMARY KEY (user_id, district_id, forecast_date)
            );
            """
        )


def _smtp_settings() -> tuple[str, int, str, str, str, bool]:
    host = os.getenv("SMTP_HOST", "").strip()
    username = os.getenv("SMTP_USERNAME", "").strip()
    password = os.getenv("SMTP_PASSWORD", "")
    sender = os.getenv("SMTP_FROM", username).strip()
    if not host or not sender:
        raise RuntimeError("Email delivery is not configured.")
    try:
        port = int(os.getenv("SMTP_PORT", "587"))
    except ValueError as error:
        raise RuntimeError("SMTP_PORT must be a valid port number.") from error
    if not 1 <= port <= 65535:
        raise RuntimeError("SMTP_PORT must be between 1 and 65535.")
    use_ssl = os.getenv("SMTP_USE_SSL", "false").lower() in {"1", "true", "yes"}
    return host, port, username, password, sender, use_ssl


def send_email(to_address: str, subject: str, body: str) -> None:
    host, port, username, password, sender, use_ssl = _smtp_settings()
    message = EmailMessage()
    message["From"] = sender
    message["To"] = to_address
    message["Subject"] = subject
    message.set_content(body)
    stage = "SSL connection" if use_ssl else "SMTP connection"
    try:
        if use_ssl:
            with smtplib.SMTP_SSL(host, port, timeout=20) as client:
                if username:
                    stage = "SMTP authentication"
                    client.login(username, password)
                stage = "message submission"
                client.send_message(message)
            return
        with smtplib.SMTP(host, port, timeout=20) as client:
            stage = "SMTP greeting"
            client.ehlo()
            stage = "STARTTLS negotiation"
            client.starttls()
            stage = "post-TLS greeting"
            client.ehlo()
            if username:
                stage = "SMTP authentication"
                client.login(username, password)
            stage = "message submission"
            client.send_message(message)
    except Exception as error:
        logger.warning("SMTP %s failed (%s).", stage, type(error).__name__)
        raise


def _hash_code(user_id: int, code: str) -> str:
    return PASSWORD_HASHER.hash(f"{user_id}:{code}")


@router.get("/preferences", response_model=NotificationPreferencesResponse)
def get_preferences(user: Annotated[UserResponse, Depends(get_current_user)]):
    with _connection() as connection:
        account = connection.execute(
            "SELECT email_verified_at FROM users WHERE id = ?", (user.id,)
        ).fetchone()
        row = connection.execute(
            "SELECT district_id, official_alerts, medium_flow, high_flow "
            "FROM notification_preferences WHERE user_id = ?",
            (user.id,),
        ).fetchone()
    return NotificationPreferencesResponse(
        email=user.email,
        email_verified=bool(account and account["email_verified_at"]),
        district_id=row["district_id"] if row else None,
        official_alerts=bool(row["official_alerts"]) if row else False,
        medium_flow=bool(row["medium_flow"]) if row else False,
        high_flow=bool(row["high_flow"]) if row else False,
    )


@router.put("/preferences", response_model=NotificationPreferencesResponse)
def update_preferences(
    preferences: NotificationPreferencesUpdate,
    request: Request,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    validate_csrf_token(request)
    enabled = preferences.official_alerts or preferences.medium_flow or preferences.high_flow
    district_id = preferences.district_id
    if enabled and (district_id is None or district_id not in DISTRICT_NAMES):
        raise HTTPException(status_code=422, detail="Choose a supported district for email alerts.")
    if enabled and not preferences.consent_to_email:
        raise HTTPException(status_code=422, detail="Confirm email notification consent.")
    now = int(time.time())
    with _connection() as connection:
        account = connection.execute(
            "SELECT email_verified_at FROM users WHERE id = ?", (user.id,)
        ).fetchone()
        if enabled and (not account or not account["email_verified_at"]):
            raise HTTPException(status_code=403, detail="Verify your email before enabling notifications.")
        connection.execute(
            """INSERT INTO notification_preferences
               (user_id, district_id, official_alerts, medium_flow, high_flow, consented_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(user_id) DO UPDATE SET
                 district_id = excluded.district_id,
                 official_alerts = excluded.official_alerts,
                 medium_flow = excluded.medium_flow,
                 high_flow = excluded.high_flow,
                 consented_at = excluded.consented_at,
                 updated_at = excluded.updated_at""",
            (
                user.id,
                district_id,
                int(preferences.official_alerts),
                int(preferences.medium_flow),
                int(preferences.high_flow),
                now if enabled else None,
                now,
            ),
        )
        connection.execute("DELETE FROM notification_flow_state WHERE user_id = ?", (user.id,))
    return get_preferences(user)


@router.post("/email-verification/request")
def request_email_verification(
    request: Request,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    validate_csrf_token(request)
    now = int(time.time())
    code = f"{secrets.randbelow(1_000_000):06d}"
    with _connection() as connection:
        account = connection.execute(
            "SELECT email_verified_at FROM users WHERE id = ?", (user.id,)
        ).fetchone()
        if account and account["email_verified_at"]:
            return {"status": "already_verified"}
        previous = connection.execute(
            "SELECT created_at FROM notification_email_codes WHERE user_id = ?", (user.id,)
        ).fetchone()
        if previous and now - previous["created_at"] < 60:
            raise HTTPException(status_code=429, detail="Wait before requesting another verification code.")
        connection.execute(
            """INSERT INTO notification_email_codes(user_id, code_hash, expires_at, created_at, attempts)
               VALUES (?, ?, ?, ?, 0)
               ON CONFLICT(user_id) DO UPDATE SET code_hash = excluded.code_hash,
                 expires_at = excluded.expires_at, created_at = excluded.created_at, attempts = 0""",
            (user.id, _hash_code(user.id, code), now + 600, now),
        )
    try:
        send_email(
            user.email,
            "Verify your flood-watch notification email",
            f"Your email verification code is {code}. It expires in 10 minutes. If you did not request this, ignore this email.",
        )
    except Exception as error:
        logger.warning("SMTP delivery failed for email verification (%s).", type(error).__name__)
        with _connection() as connection:
            connection.execute("DELETE FROM notification_email_codes WHERE user_id = ?", (user.id,))
        raise HTTPException(status_code=503, detail="Email verification could not be sent. Check email configuration.") from error
    return {"status": "verification_sent"}


@router.post("/email-verification/confirm")
def confirm_email_verification(
    code_request: EmailVerificationCode,
    request: Request,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    validate_csrf_token(request)
    now = int(time.time())
    invalid_or_expired = False
    wrong_code = False
    with _connection() as connection:
        row = connection.execute(
            "SELECT code_hash, expires_at, attempts FROM notification_email_codes WHERE user_id = ?",
            (user.id,),
        ).fetchone()
        if not row or row["expires_at"] <= now or row["attempts"] >= 5:
            connection.execute("DELETE FROM notification_email_codes WHERE user_id = ?", (user.id,))
            invalid_or_expired = True
        else:
            try:
                code_matches = PASSWORD_HASHER.verify(row["code_hash"], f"{user.id}:{code_request.code}")
            except (InvalidHashError, VerifyMismatchError):
                code_matches = False
        if row and row["expires_at"] > now and row["attempts"] < 5 and not code_matches:
            connection.execute(
                "UPDATE notification_email_codes SET attempts = attempts + 1 WHERE user_id = ?",
                (user.id,),
            )
            wrong_code = True
        elif row and row["expires_at"] > now and row["attempts"] < 5 and code_matches:
            connection.execute("UPDATE users SET email_verified_at = ? WHERE id = ?", (now, user.id))
            connection.execute("DELETE FROM notification_email_codes WHERE user_id = ?", (user.id,))
    if invalid_or_expired or wrong_code:
        raise HTTPException(status_code=400, detail="Verification code is invalid or expired.")
    return {"status": "verified"}


@router.post("/test-email")
def send_test_email(
    request: Request,
    user: Annotated[UserResponse, Depends(get_current_user)],
):
    """Send a rate-limited test message only to the signed-in user's verified address."""
    validate_csrf_token(request)
    now = int(time.time())
    with _connection() as connection:
        account = connection.execute(
            "SELECT email_verified_at FROM users WHERE id = ?", (user.id,)
        ).fetchone()
        if not account or not account["email_verified_at"]:
            raise HTTPException(status_code=403, detail="Verify your email before sending a test message.")
        reserved = connection.execute(
            """INSERT INTO notification_test_email_sends(user_id, sent_at) VALUES (?, ?)
               ON CONFLICT(user_id) DO UPDATE SET sent_at = excluded.sent_at
               WHERE notification_test_email_sends.sent_at <= ?""",
            (user.id, now, now - 300),
        )
        if reserved.rowcount != 1:
            raise HTTPException(status_code=429, detail="Wait five minutes before sending another test email.")
    try:
        send_email(
            user.email,
            "Flood Watch email delivery test",
            "This is a test message requested from your Flood Watch account. It is not a flood alert.\n\n"
            "If you did not request this message, you can ignore it.",
        )
    except Exception as error:
        logger.warning("SMTP delivery failed for test email (%s).", type(error).__name__)
        with _connection() as connection:
            connection.execute(
                "DELETE FROM notification_test_email_sends WHERE user_id = ? AND sent_at = ?",
                (user.id, now),
            )
        raise HTTPException(
            status_code=503,
            detail="Test email could not be sent. Check email configuration.",
        ) from error
    return {"status": "sent"}
