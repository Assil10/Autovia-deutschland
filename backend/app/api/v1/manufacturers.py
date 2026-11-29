"""Manufacturer and model catalogue."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.errors import AppError
from app.db.session import get_db
from app.models import Manufacturer, Model, Vehicle
from app.schemas.vehicle import ManufacturerOut, ModelOut, ModelWithBrand
from app.services.vehicle_query import PUBLIC_STATUSES

router = APIRouter(tags=["catalogue"])


@router.get("/manufacturers", response_model=list[ManufacturerOut])
def list_manufacturers(db: Session = Depends(get_db)) -> list[ManufacturerOut]:
    vehicle_counts = dict(
        db.execute(
            select(Vehicle.manufacturer_id, func.count(Vehicle.id))
            .where(Vehicle.status.in_(PUBLIC_STATUSES))
            .group_by(Vehicle.manufacturer_id)
        ).all()
    )
    model_counts = dict(
        db.execute(select(Model.manufacturer_id, func.count(Model.id)).group_by(Model.manufacturer_id)).all()
    )
    manufacturers = list(db.scalars(select(Manufacturer).order_by(Manufacturer.name)))
    return [
        ManufacturerOut(
            id=m.id,
            name=m.name,
            slug=m.slug,
            logo_url=m.logo_url,
            country=m.country,
            description=m.description,
            founded_year=m.founded_year,
            is_popular=m.is_popular,
            vehicle_count=int(vehicle_counts.get(m.id, 0)),
            model_count=int(model_counts.get(m.id, 0)),
        )
        for m in manufacturers
    ]


@router.get("/manufacturers/{slug}", response_model=ManufacturerOut)
def get_manufacturer(slug: str, db: Session = Depends(get_db)) -> ManufacturerOut:
    manufacturer = db.scalar(select(Manufacturer).where(Manufacturer.slug == slug))
    if manufacturer is None:
        raise AppError(404, "manufacturer_not_found", "Hersteller nicht gefunden.")
    vehicle_count = db.scalar(
        select(func.count(Vehicle.id)).where(
            Vehicle.manufacturer_id == manufacturer.id,
            Vehicle.status.in_(PUBLIC_STATUSES),
        )
    )
    return ManufacturerOut(
        id=manufacturer.id,
        name=manufacturer.name,
        slug=manufacturer.slug,
        logo_url=manufacturer.logo_url,
        country=manufacturer.country,
        description=manufacturer.description,
        founded_year=manufacturer.founded_year,
        is_popular=manufacturer.is_popular,
        vehicle_count=int(vehicle_count or 0),
        model_count=len(manufacturer.models),
    )


@router.get("/manufacturers/{slug}/models", response_model=list[ModelOut])
def manufacturer_models(slug: str, db: Session = Depends(get_db)) -> list[ModelOut]:
    manufacturer = db.scalar(select(Manufacturer).where(Manufacturer.slug == slug))
    if manufacturer is None:
        raise AppError(404, "manufacturer_not_found", "Hersteller nicht gefunden.")
    models = db.scalars(
        select(Model).where(Model.manufacturer_id == manufacturer.id).order_by(Model.name)
    )
    return [ModelOut.model_validate(m) for m in models]


@router.get("/models", response_model=list[ModelWithBrand])
def list_models(
    manufacturer: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=80),
    db: Session = Depends(get_db),
) -> list[ModelWithBrand]:
    stmt = select(Model).options(selectinload(Model.manufacturer)).order_by(Model.name)
    if manufacturer:
        stmt = stmt.join(Model.manufacturer).where(Manufacturer.slug == manufacturer)
    if q:
        stmt = stmt.where(Model.name.ilike(f"%{q}%"))
    models = list(db.scalars(stmt).unique())
    return [
        ModelWithBrand(
            **ModelOut.model_validate(m).model_dump(),
            manufacturer={
                "id": m.manufacturer.id,
                "name": m.manufacturer.name,
                "slug": m.manufacturer.slug,
                "logo_url": m.manufacturer.logo_url,
            },
        )
        for m in models
    ]
