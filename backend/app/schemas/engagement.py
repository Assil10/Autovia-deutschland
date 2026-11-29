"""Favorites, saved searches, inquiries, comparisons, financing, reports."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.vehicle import VehicleCard


class FavoriteCreate(BaseModel):
    vehicle_id: uuid.UUID


class FavoriteOut(BaseModel):
    id: uuid.UUID
    vehicle: VehicleCard
    created_at: datetime


class SavedSearchIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    filters: dict = {}
    result_count: int = 0


class SavedSearchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    filters: dict = {}
    result_count: int = 0
    created_at: datetime


class InquiryIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=40)
    message: str = Field(min_length=10, max_length=4000)
    privacy_accepted: bool = True

    @field_validator("privacy_accepted")
    @classmethod
    def privacy(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Bitte stimmen Sie der Datenverarbeitung zu.")
        return value


class InquiryVehicleBrief(BaseModel):
    id: uuid.UUID
    title: str
    price: int
    primary_image: str | None = None


class InquiryOut(BaseModel):
    id: uuid.UUID
    name: str
    email: EmailStr
    phone: str | None = None
    message: str
    status: str
    created_at: datetime
    vehicle: InquiryVehicleBrief | None = None
    dealer_name: str | None = None


class InquiryStatusUpdate(BaseModel):
    status: str = Field(pattern="^(new|read|responded|closed)$")


class ComparisonIn(BaseModel):
    vehicle_ids: list[uuid.UUID] = Field(min_length=1, max_length=3)


class ComparisonOut(BaseModel):
    id: uuid.UUID | None = None
    vehicles: list[VehicleCard]


class FinancingIn(BaseModel):
    price: int = Field(ge=1000, le=10_000_000)
    down_payment: int = Field(default=0, ge=0)
    annual_rate: float = Field(default=4.9, ge=0, le=30)
    months: int = Field(default=48, ge=6, le=120)

    @field_validator("down_payment")
    @classmethod
    def down_payment_below_price(cls, value: int, info) -> int:
        price = info.data.get("price")
        if price is not None and value >= price:
            raise ValueError("Die Anzahlung muss unter dem Fahrzeugpreis liegen.")
        return value


class FinancingMonth(BaseModel):
    month: int
    interest: float
    principal: float
    balance: float


class FinancingOut(BaseModel):
    price: int
    down_payment: int
    loan_amount: float
    monthly_installment: float
    total_repayment: float
    total_interest: float
    months: int
    annual_rate: float
    schedule: list[FinancingMonth] = []
    disclaimer: str


class ReportIn(BaseModel):
    vehicle_id: uuid.UUID
    reason: str = Field(min_length=3, max_length=120)
    details: str | None = Field(default=None, max_length=2000)


class ReportOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    vehicle_id: uuid.UUID | None = None
    reason: str
    details: str | None = None
    status: str
    created_at: datetime
    vehicle_title: str | None = None
