"""AUTOVIA AI schemas."""

from __future__ import annotations

import uuid

from pydantic import BaseModel, Field

from app.schemas.vehicle import VehicleCard


class AiCriteria(BaseModel):
    query: str | None = None
    manufacturer: str | None = None
    model: str | None = None
    body_type: str | None = None
    fuel_type: str | None = None
    transmission: str | None = None
    condition: str | None = None
    price_min: int | None = None
    price_max: int | None = None
    mileage_max: int | None = None
    year_min: int | None = None
    power_min: int | None = None
    city: str | None = None


class AiChatIn(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    conversation_id: uuid.UUID | None = None


class AiChatOut(BaseModel):
    conversation_id: uuid.UUID
    reply: str
    vehicles: list[VehicleCard] = []
    criteria: AiCriteria = AiCriteria()
    suggestions: list[str] = []
    provider: str = "local"
