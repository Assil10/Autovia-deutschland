"""Vehicle catalogue models: manufacturers, models, vehicles, images, features."""

from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin


class Manufacturer(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "manufacturers"

    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    country: Mapped[str | None] = mapped_column(String(80))
    logo_url: Mapped[str | None] = mapped_column(String(500))
    description: Mapped[str | None] = mapped_column(Text)
    founded_year: Mapped[int | None] = mapped_column(Integer)
    is_popular: Mapped[bool] = mapped_column(Boolean, default=False, index=True)

    models: Mapped[list["Model"]] = relationship(
        back_populates="manufacturer", cascade="all, delete-orphan"
    )
    vehicles: Mapped[list["Vehicle"]] = relationship(back_populates="manufacturer")


class Model(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "models"
    __table_args__ = (UniqueConstraint("manufacturer_id", "slug", name="uq_model_brand_slug"),)

    manufacturer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("manufacturers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(140), nullable=False)
    body_type: Mapped[str | None] = mapped_column(String(40))
    year_from: Mapped[int | None] = mapped_column(Integer)
    year_to: Mapped[int | None] = mapped_column(Integer)

    manufacturer: Mapped[Manufacturer] = relationship(back_populates="models")
    vehicles: Mapped[list["Vehicle"]] = relationship(back_populates="model")


class Vehicle(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "vehicles"
    __table_args__ = (
        Index("ix_vehicles_status_condition", "status", "condition"),
        Index("ix_vehicles_price", "price_cents"),
        Index("ix_vehicles_mileage", "mileage_km"),
    )

    dealer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("dealers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    manufacturer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("manufacturers.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    model_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("models.id", ondelete="RESTRICT"), nullable=False, index=True
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    variant: Mapped[str | None] = mapped_column(String(160))
    # new | used
    condition: Mapped[str] = mapped_column(String(20), default="used", nullable=False)
    price_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    mileage_km: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    first_registration: Mapped[date | None] = mapped_column(Date)
    fuel_type: Mapped[str] = mapped_column(String(30), nullable=False)
    transmission: Mapped[str] = mapped_column(String(30), nullable=False)
    body_type: Mapped[str] = mapped_column(String(30), nullable=False)
    power_ps: Mapped[int] = mapped_column(Integer, nullable=False)
    power_kw: Mapped[int] = mapped_column(Integer, nullable=False)
    engine_displacement_cc: Mapped[int | None] = mapped_column(Integer)
    fuel_consumption_l: Mapped[float | None] = mapped_column(Float)
    co2_emissions_g: Mapped[int | None] = mapped_column(Integer)
    doors: Mapped[int] = mapped_column(Integer, default=5)
    seats: Mapped[int] = mapped_column(Integer, default=5)
    color: Mapped[str | None] = mapped_column(String(60))
    description: Mapped[str | None] = mapped_column(Text)

    location_city: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    location_postal_code: Mapped[str] = mapped_column(String(12), nullable=False, index=True)
    latitude: Mapped[float | None] = mapped_column(Float)
    longitude: Mapped[float | None] = mapped_column(Float)

    # draft | published | reserved | sold | archived
    status: Mapped[str] = mapped_column(
        String(20), default="published", index=True, nullable=False
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    views_count: Mapped[int] = mapped_column(Integer, default=0)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    dealer: Mapped["Dealer"] = relationship(back_populates="vehicles")
    manufacturer: Mapped[Manufacturer] = relationship(back_populates="vehicles")
    model: Mapped[Model] = relationship(back_populates="vehicles")
    images: Mapped[list["VehicleImage"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
        order_by="VehicleImage.sort_order",
    )
    feature_links: Mapped[list["VehicleFeature"]] = relationship(
        back_populates="vehicle", cascade="all, delete-orphan"
    )


class VehicleImage(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "vehicle_images"
    __table_args__ = (Index("ix_vehicle_images_vehicle_order", "vehicle_id", "sort_order"),)

    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False
    )
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    alt: Mapped[str | None] = mapped_column(String(255))
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)
    # Seeded catalogue imagery is illustrative, not the actual listed car.
    is_illustrative: Mapped[bool] = mapped_column(Boolean, default=True)

    vehicle: Mapped[Vehicle] = relationship(back_populates="images")


class Feature(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "features"

    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(140), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(60), default="Komfort", index=True)
    icon: Mapped[str | None] = mapped_column(String(60))


class VehicleFeature(Base):
    __tablename__ = "vehicle_features"

    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), primary_key=True
    )
    feature_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("features.id", ondelete="CASCADE"), primary_key=True
    )

    vehicle: Mapped[Vehicle] = relationship(back_populates="feature_links")
    feature: Mapped[Feature] = relationship()
