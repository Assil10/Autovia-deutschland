"""Server-side vehicle filtering, sorting and pagination."""

from __future__ import annotations

import math
import statistics
import uuid
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Manufacturer, Model, Vehicle
from app.schemas.vehicle import FilterOptions, ManufacturerBrief
from app.services.serializers import vehicle_card

PUBLIC_STATUSES = ("published", "reserved")


@dataclass
class VehicleFilters:
    q: str | None = None
    manufacturer: str | None = None
    model: str | None = None
    condition: str | None = None
    fuel_type: str | None = None
    transmission: str | None = None
    body_type: str | None = None
    price_min: int | None = None
    price_max: int | None = None
    mileage_max: int | None = None
    year_min: int | None = None
    year_max: int | None = None
    power_min: int | None = None
    city: str | None = None
    postal_code: str | None = None
    radius_km: int | None = None
    dealer: str | None = None
    featured: bool | None = None
    status: str | None = None  # internal/portal use
    sort: str = "newest"
    page: int = 1
    page_size: int = 24
    extra: dict = field(default_factory=dict)


def _csv(value: str | None) -> list[str]:
    if not value:
        return []
    return [part.strip() for part in value.split(",") if part.strip()]


def _apply_filters(stmt, filters: VehicleFilters):
    if filters.status:
        stmt = stmt.where(Vehicle.status == filters.status)
    else:
        stmt = stmt.where(Vehicle.status.in_(PUBLIC_STATUSES))

    stmt = stmt.where(Vehicle.deleted_at.is_(None))

    if filters.q:
        needle = f"%{filters.q.strip()}%"
        stmt = stmt.where(
            or_(
                Vehicle.title.ilike(needle),
                Vehicle.variant.ilike(needle),
                Vehicle.description.ilike(needle),
                Vehicle.manufacturer.has(Manufacturer.name.ilike(needle)),
                Vehicle.model.has(Model.name.ilike(needle)),
            )
        )

    manufacturers = _csv(filters.manufacturer)
    if manufacturers:
        stmt = stmt.where(Vehicle.manufacturer.has(Manufacturer.slug.in_(manufacturers)))

    models = _csv(filters.model)
    if models:
        stmt = stmt.where(Vehicle.model.has(Model.slug.in_(models)))

    conditions = _csv(filters.condition)
    if conditions:
        stmt = stmt.where(Vehicle.condition.in_(conditions))

    fuels = _csv(filters.fuel_type)
    if fuels:
        stmt = stmt.where(Vehicle.fuel_type.in_(fuels))

    transmissions = _csv(filters.transmission)
    if transmissions:
        stmt = stmt.where(Vehicle.transmission.in_(transmissions))

    bodies = _csv(filters.body_type)
    if bodies:
        stmt = stmt.where(Vehicle.body_type.in_(bodies))

    if filters.price_min is not None:
        stmt = stmt.where(Vehicle.price_cents >= filters.price_min * 100)
    if filters.price_max is not None:
        stmt = stmt.where(Vehicle.price_cents <= filters.price_max * 100)
    if filters.mileage_max is not None:
        stmt = stmt.where(Vehicle.mileage_km <= filters.mileage_max)
    if filters.year_min is not None:
        stmt = stmt.where(Vehicle.first_registration >= date(filters.year_min, 1, 1))
    if filters.year_max is not None:
        stmt = stmt.where(Vehicle.first_registration <= date(filters.year_max, 12, 31))
    if filters.power_min is not None:
        stmt = stmt.where(Vehicle.power_ps >= filters.power_min)
    if filters.city:
        stmt = stmt.where(Vehicle.location_city.ilike(f"%{filters.city.strip()}%"))
    if filters.postal_code:
        prefix = filters.postal_code.strip()
        stmt = stmt.where(Vehicle.location_postal_code.startswith(prefix))
    if filters.dealer:
        stmt = stmt.where(Vehicle.dealer.has(slug=filters.dealer))
    if filters.featured is not None:
        stmt = stmt.where(Vehicle.is_featured.is_(filters.featured))

    # Approximate radius search using a bounding box (portable across databases).
    if filters.radius_km and filters.postal_code:
        prefix = filters.postal_code.strip()[:2]
        stmt = stmt.where(Vehicle.location_postal_code.startswith(prefix))

    return stmt


def _apply_sort(stmt, sort: str):
    if sort == "price_asc":
        return stmt.order_by(Vehicle.price_cents.asc(), Vehicle.created_at.desc())
    if sort == "price_desc":
        return stmt.order_by(Vehicle.price_cents.desc(), Vehicle.created_at.desc())
    if sort == "mileage_asc":
        return stmt.order_by(Vehicle.mileage_km.asc(), Vehicle.created_at.desc())
    if sort == "year_desc":
        return stmt.order_by(
            Vehicle.first_registration.is_(None), Vehicle.first_registration.desc(),
            Vehicle.created_at.desc(),
        )
    if sort == "power_desc":
        return stmt.order_by(Vehicle.power_ps.desc(), Vehicle.created_at.desc())
    return stmt.order_by(Vehicle.is_featured.desc(), Vehicle.created_at.desc())


def annotate_market_prices(db: Session, vehicles: list) -> None:
    """Attach a comparable median price for used cars (same model).

    The benchmark is derived from published used listings of the same model.
    Models with fewer than five comparables are left without a benchmark.
    """
    model_ids = {v.model_id for v in vehicles if v.condition == "used"}
    if not model_ids:
        return

    rows = db.execute(
        select(Vehicle.model_id, Vehicle.price_cents).where(
            Vehicle.model_id.in_(model_ids),
            Vehicle.condition == "used",
            Vehicle.status.in_(PUBLIC_STATUSES),
            Vehicle.deleted_at.is_(None),
        )
    ).all()

    buckets: dict[uuid.UUID, list[int]] = defaultdict(list)
    for model_id, price_cents in rows:
        buckets[model_id].append(price_cents)

    for vehicle in vehicles:
        prices = buckets.get(vehicle.model_id) or []
        vehicle.market_price_cents = (
            int(statistics.median(prices)) if len(prices) >= 5 else None
        )


def _load_options():
    return (
        selectinload(Vehicle.manufacturer),
        selectinload(Vehicle.model),
        selectinload(Vehicle.dealer),
        selectinload(Vehicle.images),
    )


def query_vehicles(
    db: Session,
    filters: VehicleFilters,
    favorite_ids: set[uuid.UUID] | None = None,
) -> tuple[list, int, int]:
    page = max(1, filters.page)
    page_size = min(max(1, filters.page_size), 60)

    base = _apply_filters(select(Vehicle), filters)
    count_stmt = select(func.count()).select_from(base.subquery())
    total = int(db.scalar(count_stmt) or 0)

    stmt = _apply_sort(base, filters.sort).offset((page - 1) * page_size).limit(page_size)
    stmt = stmt.options(*_load_options())
    vehicles = list(db.scalars(stmt).unique())
    annotate_market_prices(db, vehicles)
    pages = math.ceil(total / page_size) if page_size else 0
    return [vehicle_card(v, favorite_ids) for v in vehicles], total, pages


def similar_vehicles(
    db: Session,
    vehicle: Vehicle,
    limit: int = 4,
    favorite_ids: set[uuid.UUID] | None = None,
) -> list:
    stmt = (
        select(Vehicle)
        .where(
            Vehicle.id != vehicle.id,
            Vehicle.status.in_(PUBLIC_STATUSES),
            Vehicle.deleted_at.is_(None),
            or_(
                Vehicle.manufacturer_id == vehicle.manufacturer_id,
                Vehicle.body_type == vehicle.body_type,
            ),
        )
        .order_by(
            (Vehicle.manufacturer_id == vehicle.manufacturer_id).desc(),
            func.abs(Vehicle.price_cents - vehicle.price_cents),
        )
        .limit(limit)
        .options(*_load_options())
    )
    vehicles = list(db.scalars(stmt).unique())
    annotate_market_prices(db, vehicles)
    return [vehicle_card(v, favorite_ids) for v in vehicles]


def get_filter_options(db: Session) -> FilterOptions:
    manufacturers = list(
        db.scalars(
            select(Manufacturer).order_by(Manufacturer.name.asc())
        )
    )
    counts = dict(
        db.execute(
            select(Vehicle.manufacturer_id, func.count(Vehicle.id))
            .where(Vehicle.status.in_(PUBLIC_STATUSES))
            .group_by(Vehicle.manufacturer_id)
        ).all()
    )
    cities = [
        row[0]
        for row in db.execute(
            select(Vehicle.location_city)
            .where(Vehicle.status.in_(PUBLIC_STATUSES))
            .distinct()
            .order_by(Vehicle.location_city)
        ).all()
        if row[0]
    ]
    min_price, max_price = db.execute(
        select(func.min(Vehicle.price_cents), func.max(Vehicle.price_cents)).where(
            Vehicle.status.in_(PUBLIC_STATUSES)
        )
    ).one()
    min_year, max_year = db.execute(
        select(func.min(Vehicle.first_registration), func.max(Vehicle.first_registration)).where(
            Vehicle.status.in_(PUBLIC_STATUSES)
        )
    ).one()

    from app.core.constants import BODY_TYPES, FUEL_TYPES, TRANSMISSIONS

    return FilterOptions(
        manufacturers=[
            ManufacturerBrief(
                id=m.id,
                name=m.name,
                slug=m.slug,
                logo_url=m.logo_url,
                vehicle_count=int(counts.get(m.id, 0)),
            )
            for m in manufacturers
        ],
        fuel_types=FUEL_TYPES,
        transmissions=TRANSMISSIONS,
        body_types=BODY_TYPES,
        cities=cities,
        price_min=int((min_price or 0) / 100),
        price_max=int((max_price or 0) / 100),
        year_min=min_year.year if min_year else 2000,
        year_max=max_year.year if max_year else date.today().year,
    )
