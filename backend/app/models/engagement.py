"""Customer engagement: favorites, saved searches, inquiries, comparisons, events."""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin, UUIDMixin


class Favorite(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "favorites"
    __table_args__ = (UniqueConstraint("user_id", "vehicle_id", name="uq_favorite_user_vehicle"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True
    )

    user: Mapped["User"] = relationship(back_populates="favorites")
    vehicle: Mapped["Vehicle"] = relationship()


class SavedSearch(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "saved_searches"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    filters_json: Mapped[str] = mapped_column(Text, default="{}")
    result_count: Mapped[int] = mapped_column(Integer, default=0)

    user: Mapped["User"] = relationship(back_populates="saved_searches")


class Inquiry(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "inquiries"
    __table_args__ = (Index("ix_inquiries_dealer_status", "dealer_id", "status"),)

    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    dealer_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("dealers.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(40))
    message: Mapped[str] = mapped_column(Text, nullable=False)
    # new | read | responded | closed
    status: Mapped[str] = mapped_column(String(20), default="new", index=True)

    vehicle: Mapped["Vehicle"] = relationship()
    dealer: Mapped["Dealer"] = relationship(back_populates="inquiries")
    user: Mapped["User | None"] = relationship(back_populates="inquiries")


class Comparison(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "comparisons"

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )

    vehicles: Mapped[list["ComparisonVehicle"]] = relationship(
        back_populates="comparison", cascade="all, delete-orphan"
    )


class ComparisonVehicle(Base):
    __tablename__ = "comparison_vehicles"
    __table_args__ = (
        UniqueConstraint("comparison_id", "vehicle_id", name="uq_comparison_vehicle"),
    )

    comparison_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("comparisons.id", ondelete="CASCADE"), primary_key=True
    )
    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), primary_key=True
    )

    comparison: Mapped[Comparison] = relationship(back_populates="vehicles")
    vehicle: Mapped["Vehicle"] = relationship()


class SearchEvent(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "search_events"

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
    query: Mapped[str | None] = mapped_column(String(255))
    filters_json: Mapped[str | None] = mapped_column(Text)
    result_count: Mapped[int] = mapped_column(Integer, default=0)


class ListingEvent(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "listing_events"
    __table_args__ = (Index("ix_listing_events_vehicle_type", "vehicle_id", "event_type"),)

    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL")
    )
    # view | favorite | inquiry
    event_type: Mapped[str] = mapped_column(String(30), nullable=False)
