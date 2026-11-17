"""Cookie-based local account MVP with SQLite and Argon2id passwords."""
from __future__ import annotations

import hashlib
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, Field, field_validator

router = APIRouter(prefix="/auth", tags=["authentication"])
PASSWORD_HASHER = PasswordHasher(type=Type.ID)
DUMMY_PASSWORD_HASH = PASSWORD_HASHER.hash("not-a-real-account-password")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SESSION_COOKIE = "flood_session"
CSRF_COOKIE = "flood_csrf"


class Credentials(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not EMAIL_PATTERN.fullmatch(normalized):
            raise ValueError("Enter a valid email address.")
        return normalized


class UserResponse(BaseModel):
    id: int
    email: str


def _database_path() -> Path:
    configured = os.getenv("AUTH_DATABASE_PATH")
    return Path(configured).expanduser() if configured else Path(__file__).resolve().parents[1] / "data" / "auth.sqlite3"


def _cookie_secure() -> bool:
    return os.getenv("AUTH_COOKIE_SECURE", "false").lower() in {"1", "true", "yes"}


def _cookie_samesite() -> str:
    value = os.getenv("AUTH_COOKIE_SAMESITE", "strict").lower()
    if value not in {"strict", "lax", "none"}:
        raise RuntimeError("AUTH_COOKIE_SAMESITE must be strict, lax, or none.")
    if value == "none" and not _cookie_secure():
        raise RuntimeError("SameSite=None requires AUTH_COOKIE_SECURE=true.")
    return value


def _cookie_domain() -> str | None:
    return os.getenv("AUTH_COOKIE_DOMAIN") or None


def _session_ttl_seconds() -> int:
    try:
        hours = int(os.getenv("AUTH_SESSION_TTL_HOURS", "12"))
    except ValueError as error:
        raise RuntimeError("AUTH_SESSION_TTL_HOURS must be a positive integer.") from error
    if not 1 <= hours <= 24 * 30:
        raise RuntimeError("AUTH_SESSION_TTL_HOURS must be between 1 and 720.")
    return hours * 3600


def _connect() -> sqlite3.Connection:
    path = _database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")
    return connection


@contextmanager
def _connection():
    connection = _connect()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_auth_database() -> None:
    with _connection() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL COLLATE NOCASE UNIQUE,
                password_hash TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                expires_at INTEGER NOT NULL,
                created_at INTEGER NOT NULL
            );
            CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
            """
        )


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def validate_csrf_token(request: Request) -> str:
    cookie = request.cookies.get(CSRF_COOKIE, "")
    header = request.headers.get("x-csrf-token", "")
    if not cookie or not header or not secrets.compare_digest(cookie, header):
        raise HTTPException(status_code=403, detail="CSRF validation failed.")
    return cookie


def _set_cookie(response: Response, name: str, value: str, *, http_only: bool, max_age: int) -> None:
    response.set_cookie(
        name,
        value,
        max_age=max_age,
        httponly=http_only,
        secure=_cookie_secure(),
        samesite=_cookie_samesite(),
        path="/",
        domain=_cookie_domain(),
    )


def _issue_session(request: Request, response: Response, user_id: int, csrf: str) -> None:
    now = int(time.time())
    ttl = _session_ttl_seconds()
    token = secrets.token_urlsafe(32)
    with _connection() as connection:
        connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        previous_token = request.cookies.get(SESSION_COOKIE)
        if previous_token:
            connection.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(previous_token),))
        connection.execute(
            "INSERT INTO sessions(token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
            (_token_hash(token), user_id, now + ttl, now),
        )
    _set_cookie(response, SESSION_COOKIE, token, http_only=True, max_age=ttl)
    _set_cookie(response, CSRF_COOKIE, csrf, http_only=False, max_age=ttl)


def get_optional_current_user(request: Request, response: Response) -> UserResponse | None:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    now = int(time.time())
    with _connection() as connection:
        row = connection.execute(
            """SELECT users.id, users.email, sessions.expires_at FROM sessions
               JOIN users ON users.id = sessions.user_id
               WHERE sessions.token_hash = ? AND sessions.expires_at > ?""",
            (_token_hash(token), now),
        ).fetchone()
        connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    if row is None:
        return None
    # Older sessions were scoped to /auth. Reissue the same token at / so
    # authenticated requests to /community/reports work without forcing logout.
    _set_cookie(response, SESSION_COOKIE, token, http_only=True, max_age=row["expires_at"] - now)
    return UserResponse(id=row["id"], email=row["email"])


def get_current_user(request: Request, response: Response) -> UserResponse:
    user = get_optional_current_user(request, response)
    if user is None:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return user


@router.get("/csrf")
def get_csrf_token(request: Request, response: Response) -> dict[str, str]:
    token = request.cookies.get(CSRF_COOKIE) or secrets.token_urlsafe(32)
    _set_cookie(response, CSRF_COOKIE, token, http_only=False, max_age=86400)
    return {"csrf_token": token}


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(credentials: Credentials, request: Request, response: Response) -> UserResponse:
    csrf = validate_csrf_token(request)
    password_hash = PASSWORD_HASHER.hash(credentials.password)
    now = int(time.time())
    try:
        with _connection() as connection:
            cursor = connection.execute(
                "INSERT INTO users(email, password_hash, created_at) VALUES (?, ?, ?)",
                (credentials.email, password_hash, now),
            )
            user_id = cursor.lastrowid
    except sqlite3.IntegrityError as error:
        raise HTTPException(status_code=409, detail="An account with this email already exists.") from error
    if user_id is None:
        raise HTTPException(status_code=500, detail="Account could not be created.")
    _issue_session(request, response, user_id, csrf)
    return UserResponse(id=user_id, email=credentials.email)


@router.post("/login", response_model=UserResponse)
def login(credentials: Credentials, request: Request, response: Response) -> UserResponse:
    csrf = validate_csrf_token(request)
    with _connection() as connection:
        row = connection.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ? COLLATE NOCASE",
            (credentials.email,),
        ).fetchone()
    stored_hash = row["password_hash"] if row else DUMMY_PASSWORD_HASH
    valid_password = False
    try:
        valid_password = PASSWORD_HASHER.verify(stored_hash, credentials.password)
    except (VerifyMismatchError, InvalidHashError):
        pass
    if not row or not valid_password:
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    _issue_session(request, response, row["id"], csrf)
    return UserResponse(id=row["id"], email=row["email"])


@router.get("/me", response_model=UserResponse)
def current_user(user: Annotated[UserResponse, Depends(get_current_user)]) -> UserResponse:
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response) -> Response:
    validate_csrf_token(request)
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        with _connection() as connection:
            connection.execute("DELETE FROM sessions WHERE token_hash = ?", (_token_hash(token),))
    for cookie_path in ("/", "/auth"):
        response.delete_cookie(SESSION_COOKIE, path=cookie_path, domain=_cookie_domain(), secure=_cookie_secure(), httponly=True, samesite=_cookie_samesite())
        response.delete_cookie(CSRF_COOKIE, path=cookie_path, domain=_cookie_domain(), secure=_cookie_secure(), httponly=False, samesite=_cookie_samesite())
    response.status_code = status.HTTP_204_NO_CONTENT
    return response
