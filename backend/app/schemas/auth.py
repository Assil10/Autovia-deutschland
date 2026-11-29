"""Authentication and user schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    phone: str | None = Field(default=None, max_length=40)
    city: str | None = Field(default=None, max_length=120)
    postal_code: str | None = Field(default=None, max_length=12)
    newsletter_opt_in: bool = False
    accept_terms: bool = True

    @field_validator("password")
    @classmethod
    def password_strength(cls, value: str) -> str:
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("Das Passwort muss Buchstaben und Zahlen enthalten.")
        return value

    @field_validator("accept_terms")
    @classmethod
    def terms_accepted(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Bitte akzeptieren Sie die Nutzungsbedingungen.")
        return value


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class ProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    phone: str | None = None
    street: str | None = None
    postal_code: str | None = None
    city: str | None = None
    preferred_contact: str = "email"
    newsletter_opt_in: bool = False


class MeOut(UserOut):
    profile: ProfileOut | None = None
    dealer_slug: str | None = None
    dealer_status: str | None = None


class ProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    phone: str | None = Field(default=None, max_length=40)
    street: str | None = Field(default=None, max_length=160)
    postal_code: str | None = Field(default=None, max_length=12)
    city: str | None = Field(default=None, max_length=120)
    preferred_contact: str | None = Field(default=None, pattern="^(email|phone)$")
    newsletter_opt_in: bool | None = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, value: str) -> str:
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("Das Passwort muss Buchstaben und Zahlen enthalten.")
        return value


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: MeOut


class DealerRegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    dealership_name: str = Field(min_length=2, max_length=160)
    street: str = Field(min_length=3, max_length=160)
    postal_code: str = Field(min_length=4, max_length=12)
    city: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=5, max_length=40)
    website: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("password")
    @classmethod
    def password_strength(cls, value: str) -> str:
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("Das Passwort muss Buchstaben und Zahlen enthalten.")
        return value
