"""Vehicle comparison endpoints."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.errors import AppError
from app.db.session import get_db
from app.models import Comparison, ComparisonVehicle, User, Vehicle
from app.schemas.common import Message
from app.schemas.engagement import ComparisonIn, ComparisonOut
from app.services.serializers import vehicle_card
from app.services.vehicle_query import PUBLIC_STATUSES

router = APIRouter(prefix="/comparisons", tags=["comparisons"])


def _load_vehicles(db: Session, ids: list[uuid.UUID]) -> list[Vehicle]:
    return list(
        db.scalars(
            select(Vehicle)
            .where(Vehicle.id.in_(ids), Vehicle.status.in_(PUBLIC_STATUSES))
            .options(
                selectinload(Vehicle.manufacturer),
                selectinload(Vehicle.model),
                selectinload(Vehicle.dealer),
                selectinload(Vehicle.images),
            )
        )
    )


@router.get("", response_model=list[ComparisonOut])
def list_comparisons(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[ComparisonOut]:
    rows = list(
        db.scalars(
            select(Comparison)
            .where(Comparison.user_id == user.id)
            .options(selectinload(Comparison.vehicles).selectinload(ComparisonVehicle.vehicle))
            .order_by(Comparison.created_at.desc())
            .limit(10)
        )
    )
    result = []
    for row in rows:
        vehicles = [link.vehicle for link in row.vehicles if link.vehicle]
        result.append(
            ComparisonOut(
                id=row.id,
                vehicles=[vehicle_card(v, {v.id for v in vehicles}) for v in vehicles],
            )
        )
    return result


@router.post("", response_model=ComparisonOut, status_code=201)
def create_comparison(
    payload: ComparisonIn,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> ComparisonOut:
    unique_ids = list(dict.fromkeys(payload.vehicle_ids))
    if len(unique_ids) > 3:
        raise AppError(400, "too_many_vehicles", "Es können maximal drei Fahrzeuge verglichen werden.")
    vehicles = _load_vehicles(db, unique_ids)
    if len(vehicles) != len(unique_ids):
        raise AppError(404, "vehicle_not_found", "Mindestens ein Fahrzeug wurde nicht gefunden.")
    cards = [vehicle_card(v, {v.id for v in vehicles}) for v in vehicles]
    comparison_id = None
    if user:
        row = Comparison(user_id=user.id)
        row.vehicles = [ComparisonVehicle(vehicle_id=v.id) for v in vehicles]
        db.add(row)
        db.commit()
        db.refresh(row)
        comparison_id = row.id
    return ComparisonOut(id=comparison_id, vehicles=cards)


@router.get("/latest", response_model=ComparisonOut)
def latest_comparison(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ComparisonOut:
    row = db.scalar(
        select(Comparison)
        .where(Comparison.user_id == user.id)
        .options(selectinload(Comparison.vehicles).selectinload(ComparisonVehicle.vehicle))
        .order_by(Comparison.created_at.desc())
    )
    if row is None:
        return ComparisonOut(vehicles=[])
    vehicles = [link.vehicle for link in row.vehicles if link.vehicle]
    return ComparisonOut(
        id=row.id,
        vehicles=[vehicle_card(v, {v.id for v in vehicles}) for v in vehicles],
    )


@router.delete("/{comparison_id}", response_model=Message)
def delete_comparison(
    comparison_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Message:
    row = db.scalar(
        select(Comparison).where(
            Comparison.id == comparison_id, Comparison.user_id == user.id
        )
    )
    if row is None:
        raise AppError(404, "comparison_not_found", "Vergleich nicht gefunden.")
    db.delete(row)
    db.commit()
    return Message(message="Vergleich gelöscht.")
