"""Dealer schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class DealerOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    logo_url: str | None = None
    description: str | None = None
    street: str | None = None
    postal_code: str | None = None
    city: str | None = None
    phone: str | None = None
    email: EmailStr | None = None
    website: str | None = None
    opening_hours: dict[str, str] = {}
    verification_status: str = "approved"
    rating: float = 0
    review_count: int = 0
    is_featured: bool = False
    vehicle_count: int = 0


class DealerProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = Field(default=None, max_length=4000)
    street: str | None = Field(default=None, max_length=160)
    postal_code: str | None = Field(default=None, max_length=12)
    city: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=40)
    email: EmailStr | None = None
    website: str | None = Field(default=None, max_length=255)
    opening_hours: dict[str, str] | None = None


class DealerAdminOut(DealerOut):
    owner_email: str | None = None
    owner_name: str | None = None
    created_at: datetime
    rejection_reason: str | None = None


class DealerRejectIn(BaseModel):
    reason: str = Field(min_length=3, max_length=1000)
