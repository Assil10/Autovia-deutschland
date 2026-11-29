"""Registration, login and session endpoints."""

from __future__ import annotations

import re

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.errors import AppError
from app.core.security import create_access_token, hash_password, verify_password
from app.db.session import get_db
from app.models import CustomerProfile, Dealer, User
from app.schemas.auth import (
    DealerRegisterIn,
    LoginIn,
    MeOut,
    ProfileOut,
    RegisterIn,
    TokenOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def slugify(value: str) -> str:
    value = value.lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    value = re.sub(r"[^a-z0-9]+", "-", value).strip("-")
    return value or "haendler"


def build_me(user: User, dealer: Dealer | None = None) -> MeOut:
    profile = None
    if user.customer_profile:
        profile = ProfileOut.model_validate(user.customer_profile)
    return MeOut(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        profile=profile,
        dealer_slug=dealer.slug if dealer else None,
        dealer_status=dealer.verification_status if dealer else None,
    )


@router.post("/register", response_model=TokenOut, status_code=201)
def register(payload: RegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise AppError(
            409,
            "email_taken",
            "Diese E-Mail-Adresse ist bereits registriert.",
            {"email": "Bitte wählen Sie eine andere E-Mail-Adresse."},
        )
    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="customer",
    )
    user.customer_profile = CustomerProfile(
        phone=payload.phone,
        city=payload.city,
        postal_code=payload.postal_code,
        newsletter_opt_in=payload.newsletter_opt_in,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(str(user.id), user.role)
    return TokenOut(access_token=token, user=build_me(user))


@router.post("/login", response_model=TokenOut)
def login(payload: LoginIn, db: Session = Depends(get_db)) -> TokenOut:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise AppError(401, "invalid_credentials", "E-Mail-Adresse oder Passwort ist falsch.")
    if not user.is_active:
        raise AppError(403, "account_disabled", "Ihr Konto wurde deaktiviert.")
    dealer = db.scalar(select(Dealer).where(Dealer.user_id == user.id))
    token = create_access_token(str(user.id), user.role)
    return TokenOut(access_token=token, user=build_me(user, dealer))


@router.get("/me", response_model=MeOut)
def me(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> MeOut:
    dealer = db.scalar(select(Dealer).where(Dealer.user_id == user.id))
    return build_me(user, dealer)


@router.post("/dealer-register", response_model=TokenOut, status_code=201)
def dealer_register(payload: DealerRegisterIn, db: Session = Depends(get_db)) -> TokenOut:
    email = payload.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise AppError(409, "email_taken", "Diese E-Mail-Adresse ist bereits registriert.")

    base_slug = slugify(payload.dealership_name)
    slug = base_slug
    counter = 1
    while db.scalar(select(Dealer).where(Dealer.slug == slug)):
        counter += 1
        slug = f"{base_slug}-{counter}"

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role="dealer",
    )
    db.add(user)
    db.flush()

    dealer = Dealer(
        user_id=user.id,
        name=payload.dealership_name.strip(),
        slug=slug,
        description=payload.description,
        street=payload.street,
        postal_code=payload.postal_code,
        city=payload.city,
        phone=payload.phone,
        email=email,
        website=payload.website,
        verification_status="pending",
        opening_hours='{"Mo-Fr": "09:00-18:00", "Sa": "10:00-14:00"}',
    )
    db.add(dealer)
    db.commit()
    db.refresh(user)
    db.refresh(dealer)

    token = create_access_token(str(user.id), user.role)
    return TokenOut(access_token=token, user=build_me(user, dealer))
