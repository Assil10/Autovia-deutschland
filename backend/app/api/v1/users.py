"""Authenticated customer profile endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.v1.auth import build_me
from app.core.errors import AppError
from app.core.security import hash_password, verify_password
from app.db.session import get_db
from app.models import Dealer, User
from app.schemas.auth import MeOut, PasswordChange, ProfileUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=MeOut)
def get_me(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> MeOut:
    dealer = db.scalar(select(Dealer).where(Dealer.user_id == user.id))
    return build_me(user, dealer)


@router.patch("/me", response_model=MeOut)
def update_me(
    payload: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MeOut:
    data = payload.model_dump(exclude_unset=True)
    if "full_name" in data and data["full_name"]:
        user.full_name = data.pop("full_name").strip()
    if user.customer_profile:
        for field in (
            "phone",
            "street",
            "postal_code",
            "city",
            "preferred_contact",
            "newsletter_opt_in",
        ):
            if field in data:
                setattr(user.customer_profile, field, data[field])
    db.commit()
    db.refresh(user)
    dealer = db.scalar(select(Dealer).where(Dealer.user_id == user.id))
    return build_me(user, dealer)


@router.post("/me/password")
def change_password(
    payload: PasswordChange,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    if not verify_password(payload.current_password, user.password_hash):
        raise AppError(400, "invalid_password", "Das aktuelle Passwort ist falsch.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Ihr Passwort wurde aktualisiert."}
