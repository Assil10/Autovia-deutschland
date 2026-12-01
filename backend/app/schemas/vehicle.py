"""Vehicle catalogue schemas."""

from __future__ import annotations

import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class ManufacturerBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    logo_url: str | None = None
    vehicle_count: int = 0


class ManufacturerOut(ManufacturerBrief):
    country: str | None = None
    description: str | None = None
    founded_year: int | None = None
    is_popular: bool = False
    vehicle_count: int = 0
    model_count: int = 0


class ModelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    body_type: str | None = None
    year_from: int | None = None
    year_to: int | None = None


class ModelWithBrand(ModelOut):
    manufacturer: ManufacturerBrief


class VehicleImageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    url: str
    alt: str | None = None
    sort_order: int = 0
    is_primary: bool = False
    is_illustrative: bool = True


class DealerBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    logo_url: str | None = None
    city: str | None = None
    postal_code: str | None = None
    phone: str | None = None
    rating: float = 0
    verification_status: str = "approved"


class FeatureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    slug: str
    category: str
    icon: str | None = None


class VehicleCard(BaseModel):
    id: uuid.UUID
    title: str
    variant: str | None = None
    condition: str
    price: int
    mileage_km: int
    first_registration: date | None = None
    registration_year: int | None = None
    fuel_type: str
    transmission: str
    body_type: str
    power_ps: int
    power_kw: int
    location_city: str
    location_postal_code: str
    manufacturer: ManufacturerBrief
    model: ModelOut
    dealer: DealerBrief
    primary_image: str | None = None
    images: list[VehicleImageOut] = []
    is_featured: bool = False
    status: str
    created_at: datetime
    is_favorite: bool = False
    is_illustrative: bool = True
    market_price: int | None = None
    below_market: bool = False


class VehicleDetail(VehicleCard):
    description: str | None = None
    engine_displacement_cc: int | None = None
    fuel_consumption_l: float | None = None
    co2_emissions_g: int | None = None
    doors: int = 5
    seats: int = 5
    color: str | None = None
    features: list[FeatureOut] = []
    dealer: DealerBrief
    views_count: int = 0
    published_at: datetime | None = None


class VehicleListResponse(BaseModel):
    items: list[VehicleCard]
    total: int
    page: int
    page_size: int
    pages: int


class SimilarVehicles(BaseModel):
    items: list[VehicleCard]


class FilterOptions(BaseModel):
    manufacturers: list[ManufacturerBrief]
    fuel_types: list[str]
    transmissions: list[str]
    body_types: list[str]
    cities: list[str]
    price_min: int
    price_max: int
    year_min: int
    year_max: int


class VehicleCreate(BaseModel):
    manufacturer_id: uuid.UUID
    model_id: uuid.UUID
    title: str = Field(min_length=3, max_length=200)
    variant: str | None = Field(default=None, max_length=160)
    condition: str = Field(pattern="^(new|used)$")
    price: int = Field(ge=0, le=100_000_000)
    mileage_km: int = Field(ge=0, le=2_000_000)
    first_registration: date | None = None
    fuel_type: str = Field(min_length=2, max_length=30)
    transmission: str = Field(min_length=2, max_length=30)
    body_type: str = Field(min_length=2, max_length=30)
    power_ps: int = Field(ge=1, le=3000)
    power_kw: int | None = Field(default=None, ge=1, le=2200)
    engine_displacement_cc: int | None = Field(default=None, ge=0, le=20_000)
    fuel_consumption_l: float | None = Field(default=None, ge=0, le=100)
    co2_emissions_g: int | None = Field(default=None, ge=0, le=2000)
    doors: int = Field(default=5, ge=1, le=7)
    seats: int = Field(default=5, ge=1, le=9)
    color: str | None = Field(default=None, max_length=60)
    description: str | None = Field(default=None, max_length=6000)
    location_city: str = Field(min_length=2, max_length=120)
    location_postal_code: str = Field(min_length=4, max_length=12)
    status: str = Field(default="draft", pattern="^(draft|published)$")
    is_featured: bool = False
    feature_ids: list[uuid.UUID] = []


class VehicleUpdate(BaseModel):
    manufacturer_id: uuid.UUID | None = None
    model_id: uuid.UUID | None = None
    title: str | None = Field(default=None, min_length=3, max_length=200)
    variant: str | None = Field(default=None, max_length=160)
    condition: str | None = Field(default=None, pattern="^(new|used)$")
    price: int | None = Field(default=None, ge=0, le=100_000_000)
    mileage_km: int | None = Field(default=None, ge=0, le=2_000_000)
    first_registration: date | None = None
    fuel_type: str | None = Field(default=None, min_length=2, max_length=30)
    transmission: str | None = Field(default=None, min_length=2, max_length=30)
    body_type: str | None = Field(default=None, min_length=2, max_length=30)
    power_ps: int | None = Field(default=None, ge=1, le=3000)
    power_kw: int | None = Field(default=None, ge=1, le=2200)
    engine_displacement_cc: int | None = Field(default=None, ge=0, le=20_000)
    fuel_consumption_l: float | None = Field(default=None, ge=0, le=100)
    co2_emissions_g: int | None = Field(default=None, ge=0, le=2000)
    doors: int | None = Field(default=None, ge=1, le=7)
    seats: int | None = Field(default=None, ge=1, le=9)
    color: str | None = Field(default=None, max_length=60)
    description: str | None = Field(default=None, max_length=6000)
    location_city: str | None = Field(default=None, min_length=2, max_length=120)
    location_postal_code: str | None = Field(default=None, min_length=4, max_length=12)
    is_featured: bool | None = None
    feature_ids: list[uuid.UUID] | None = None
