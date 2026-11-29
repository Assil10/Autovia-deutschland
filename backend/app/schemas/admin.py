"""Administration schemas."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.dealer import DealerAdminOut
from app.schemas.vehicle import ManufacturerOut


class AdminOverview(BaseModel):
    users_total: int
    customers_total: int
    dealers_total: int
    dealers_pending: int
    vehicles_total: int
    vehicles_published: int
    vehicles_sold: int
    inquiries_total: int
    inquiries_new: int
    favorites_total: int
    views_total: int
    open_reports: int
    monthly_listings: list[dict]
    monthly_inquiries: list[dict]
    top_manufacturers: list[dict]
    top_dealers: list[dict]


class AdminUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    created_at: datetime
    dealer_name: str | None = None
    dealer_status: str | None = None


class UserStatusUpdate(BaseModel):
    is_active: bool


class VehicleModerationUpdate(BaseModel):
    status: str = Field(pattern="^(draft|published|reserved|sold|archived)$")


class ManufacturerIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str = Field(min_length=2, max_length=120)
    country: str | None = None
    logo_url: str | None = None
    description: str | None = None
    founded_year: int | None = Field(default=None, ge=1800, le=2100)
    is_popular: bool = False


class ModelIn(BaseModel):
    manufacturer_id: uuid.UUID
    name: str = Field(min_length=1, max_length=120)
    slug: str = Field(min_length=1, max_length=140)
    body_type: str | None = None
    year_from: int | None = None
    year_to: int | None = None


class AdminVehicleRow(BaseModel):
    id: uuid.UUID
    title: str
    dealer_name: str
    price: int
    status: str
    condition: str
    views_count: int
    created_at: datetime
    primary_image: str | None = None
