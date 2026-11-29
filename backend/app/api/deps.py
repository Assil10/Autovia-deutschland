"""Authentication / authorization dependencies."""

from __future__ import annotations

import uuid
from collections.abc import Callable

import jwt
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models import Dealer, User

bearer = HTTPBearer(auto_error=False)


def _unauthorized(message: str = "Bitte melden Sie sich an.") -> AppError:
    return AppError(401, "not_authenticated", message)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise _unauthorized()
    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.PyJWTError:
        raise _unauthorized("Ihre Sitzung ist abgelaufen. Bitte erneut anmelden.")
    try:
        user_id = uuid.UUID(str(payload.get("sub")))
    except (ValueError, TypeError):
        raise _unauthorized()
    user = db.get(User, user_id)
    if user is None or user.deleted_at is not None:
        raise _unauthorized()
    if not user.is_active:
        raise AppError(403, "account_disabled", "Ihr Konto wurde deaktiviert.")
    return user


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User | None:
    if credentials is None:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user = db.get(User, uuid.UUID(str(payload.get("sub"))))
    except (jwt.PyJWTError, ValueError, TypeError):
        return None
    if user is None or user.deleted_at is not None or not user.is_active:
        return None
    return user


def require_roles(*roles: str) -> Callable:
    def dependency(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles:
            raise AppError(
                403,
                "forbidden",
                "Sie haben keine Berechtigung für diesen Bereich.",
            )
        return user

    return dependency


def get_current_dealer(
    user: User = Depends(require_roles("dealer")),
    db: Session = Depends(get_db),
) -> Dealer:
    dealer = db.scalar(select(Dealer).where(Dealer.user_id == user.id))
    if dealer is None:
        raise AppError(403, "no_dealer_profile", "Kein Händlerprofil gefunden.")
    return dealer


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
