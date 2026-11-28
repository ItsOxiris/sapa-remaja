"""Session auth, CSRF, role guards, rate limiting. The backend is the only authority for identity/scope."""
import hashlib
import secrets
import time
from collections import defaultdict, deque
from datetime import timedelta

from fastapi import Depends, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .errors import AppError
from .models import AuthSession, User, utcnow

COOKIE_NAME = "sapa_session"
CSRF_HEADER = "x-sapa-csrf"
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(db: Session, user: User, response: Response) -> None:
    token = secrets.token_urlsafe(32)
    ttl = get_settings().session_ttl_minutes
    db.add(AuthSession(token_hash=_hash(token), user_id=user.id, expires_at=utcnow() + timedelta(minutes=ttl)))
    response.set_cookie(COOKIE_NAME, token, httponly=True, samesite="strict", secure=get_settings().cookie_secure,
                        max_age=ttl * 60, path="/")


def revoke_session(db: Session, request: Request, response: Response) -> None:
    token = request.cookies.get(COOKIE_NAME)
    if token:
        s = db.scalar(select(AuthSession).where(AuthSession.token_hash == _hash(token)))
        if s:
            s.revoked = True
    response.delete_cookie(COOKIE_NAME, path="/")


def revoke_all_sessions(db: Session, user_id: str) -> None:
    for s in db.scalars(select(AuthSession).where(AuthSession.user_id == user_id, AuthSession.revoked.is_(False))):
        s.revoked = True


def csrf_guard(request: Request) -> None:
    """SameSite=Strict cookie + required custom header (cannot be sent cross-site without CORS)."""
    if request.method not in SAFE_METHODS and request.headers.get(CSRF_HEADER) != "1":
        raise AppError(403, "csrf_failed", "Permintaan ditolak.")


def current_user(request: Request, db: Session = Depends(get_db)) -> User:
    csrf_guard(request)
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise AppError(401, "unauthenticated", "Silakan masuk terlebih dahulu.")
    s = db.scalar(select(AuthSession).where(AuthSession.token_hash == _hash(token)))
    if s is None or s.revoked or s.expires_at < utcnow():
        raise AppError(401, "unauthenticated", "Sesi berakhir. Silakan masuk lagi.")
    user = db.get(User, s.user_id)
    if user is None or user.status != "active":
        raise AppError(401, "unauthenticated", "Akun tidak aktif.")
    request.state.user_id = user.id
    return user


def require_role(*roles: str):
    def dep(user: User = Depends(current_user)) -> User:
        if user.role not in roles:
            raise AppError(403, "forbidden", "Akses tidak diizinkan untuk peran ini.")
        return user
    return dep


adolescent_only = require_role("adolescent")
staff_only = require_role("counsellor", "pkpr")
admin_only = require_role("admin")


class RateLimiter:
    """In-memory sliding window. Adequate for a single-process demo; use Redis in production."""

    def __init__(self) -> None:
        self.hits: dict[str, deque] = defaultdict(deque)

    def check(self, key: str, limit: int, window: float = 60.0) -> None:
        now = time.monotonic()
        q = self.hits[key]
        while q and now - q[0] > window:
            q.popleft()
        if len(q) >= limit:
            raise AppError(429, "rate_limited", "Terlalu banyak permintaan. Coba lagi sebentar lagi.")
        q.append(now)

    def reset(self) -> None:
        self.hits.clear()


limiter = RateLimiter()


def rate_limit(bucket: str, per_minute: int | None = None):
    def dep(request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        limiter.check(f"{bucket}:{ip}", per_minute or get_settings().rate_limit_per_minute)
    return dep
