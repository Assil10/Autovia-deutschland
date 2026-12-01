"""Public vehicle catalogue endpoints."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_optional_user
from app.core.errors import AppError
from app.db.session import get_db
from app.models import Favorite, ListingEvent, Report, User, Vehicle, VehicleFeature
from app.schemas.common import Message
from app.schemas.engagement import ReportIn
from app.schemas.vehicle import (
    FilterOptions,
    SimilarVehicles,
    VehicleDetail,
    VehicleListResponse,
)
from app.services.serializers import vehicle_card, vehicle_detail
from app.services.vehicle_query import (
    PUBLIC_STATUSES,
    VehicleFilters,
    get_filter_options,
    query_vehicles,
    similar_vehicles,
)

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


def favorite_ids_for(db: Session, user: User | None) -> set[uuid.UUID]:
    if user is None:
        return set()
    return set(
        db.scalars(select(Favorite.vehicle_id).where(Favorite.user_id == user.id)).all()
    )


def _detail_query():
    return (
        select(Vehicle)
        .where(Vehicle.deleted_at.is_(None))
        .options(
            selectinload(Vehicle.manufacturer),
            selectinload(Vehicle.model),
            selectinload(Vehicle.dealer),
            selectinload(Vehicle.images),
            selectinload(Vehicle.feature_links).selectinload(VehicleFeature.feature),
        )
    )


@router.get("", response_model=VehicleListResponse)
def list_vehicles(
    q: str | None = Query(default=None, max_length=120),
    manufacturer: str | None = Query(default=None, max_length=300),
    model: str | None = Query(default=None, max_length=300),
    condition: str | None = Query(default=None, max_length=40),
    fuel_type: str | None = Query(default=None, max_length=300),
    transmission: str | None = Query(default=None, max_length=300),
    body_type: str | None = Query(default=None, max_length=300),
    price_min: int | None = Query(default=None, ge=0),
    price_max: int | None = Query(default=None, ge=0),
    mileage_max: int | None = Query(default=None, ge=0),
    year_min: int | None = Query(default=None, ge=1900, le=2100),
    year_max: int | None = Query(default=None, ge=1900, le=2100),
    power_min: int | None = Query(default=None, ge=0),
    city: str | None = Query(default=None, max_length=120),
    postal_code: str | None = Query(default=None, max_length=12),
    radius_km: int | None = Query(default=None, ge=0, le=500),
    dealer: str | None = Query(default=None, max_length=180),
    featured: bool | None = Query(default=None),
    sort: str = Query(default="relevance", pattern="^(newest|price_asc|price_desc|mileage_asc|year_desc|power_desc|relevance)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=24, ge=1, le=60),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> VehicleListResponse:
    filters = VehicleFilters(
        q=q,
        manufacturer=manufacturer,
        model=model,
        condition=condition,
        fuel_type=fuel_type,
        transmission=transmission,
        body_type=body_type,
        price_min=price_min,
        price_max=price_max,
        mileage_max=mileage_max,
        year_min=year_min,
        year_max=year_max,
        power_min=power_min,
        city=city,
        postal_code=postal_code,
        radius_km=radius_km,
        dealer=dealer,
        featured=featured,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    items, total, pages = query_vehicles(db, filters, favorite_ids_for(db, user))
    return VehicleListResponse(
        items=items, total=total, page=page, page_size=page_size, pages=pages
    )


@router.get("/filters", response_model=FilterOptions)
def filters(db: Session = Depends(get_db)) -> FilterOptions:
    return get_filter_options(db)


@router.get("/{vehicle_id}", response_model=VehicleDetail)
def get_vehicle(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> VehicleDetail:
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle_id))
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    if vehicle.status not in PUBLIC_STATUSES and not (
        user and (user.role == "admin" or (user.role == "dealer" and vehicle.dealer.user_id == user.id))
    ):
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    return vehicle_detail(vehicle, favorite_ids_for(db, user))


@router.get("/{vehicle_id}/similar", response_model=SimilarVehicles)
def get_similar(
    vehicle_id: uuid.UUID,
    limit: int = Query(default=4, ge=1, le=8),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> SimilarVehicles:
    vehicle = db.scalar(select(Vehicle).where(Vehicle.id == vehicle_id))
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    return SimilarVehicles(
        items=similar_vehicles(db, vehicle, limit, favorite_ids_for(db, user))
    )


@router.post("/{vehicle_id}/view", response_model=Message)
def register_view(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> Message:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    vehicle.views_count += 1
    db.add(
        ListingEvent(
            vehicle_id=vehicle.id,
            user_id=user.id if user else None,
            event_type="view",
        )
    )
    db.commit()
    return Message(message="Ansicht registriert.")


@router.post("/{vehicle_id}/report", response_model=Message, status_code=201)
def report_vehicle(
    vehicle_id: uuid.UUID,
    payload: ReportIn,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> Message:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    db.add(
        Report(
            reporter_id=user.id if user else None,
            vehicle_id=vehicle.id,
            reason=payload.reason,
            details=payload.details,
        )
    )
    db.commit()
    return Message(message="Vielen Dank. Ihr Hinweis wurde an die Moderation weitergeleitet.")
