"""Customer favorites."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user
from app.core.errors import AppError
from app.db.session import get_db
from app.models import Favorite, ListingEvent, User, Vehicle
from app.schemas.common import Message
from app.schemas.engagement import FavoriteCreate, FavoriteOut
from app.services.serializers import vehicle_card
from app.services.vehicle_query import PUBLIC_STATUSES

router = APIRouter(prefix="/favorites", tags=["favorites"])

_LOAD = (
    selectinload(Favorite.vehicle).selectinload(Vehicle.manufacturer),
    selectinload(Favorite.vehicle).selectinload(Vehicle.model),
    selectinload(Favorite.vehicle).selectinload(Vehicle.dealer),
    selectinload(Favorite.vehicle).selectinload(Vehicle.images),
)


@router.get("", response_model=list[FavoriteOut])
def list_favorites(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[FavoriteOut]:
    rows = list(
        db.scalars(
            select(Favorite)
            .where(Favorite.user_id == user.id)
            .options(*_LOAD)
            .order_by(Favorite.created_at.desc())
        )
    )
    favorites = {row.vehicle_id for row in rows}
    return [
        FavoriteOut(
            id=row.id,
            vehicle=vehicle_card(row.vehicle, favorites),
            created_at=row.created_at,
        )
        for row in rows
        if row.vehicle is not None
    ]


@router.post("", response_model=FavoriteOut, status_code=201)
def add_favorite(
    payload: FavoriteCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> FavoriteOut:
    vehicle = db.scalar(
        select(Vehicle).where(
            Vehicle.id == payload.vehicle_id, Vehicle.status.in_(PUBLIC_STATUSES)
        )
    )
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    existing = db.scalar(
        select(Favorite).where(
            Favorite.user_id == user.id, Favorite.vehicle_id == payload.vehicle_id
        )
    )
    if existing:
        raise AppError(409, "already_favorite", "Dieses Fahrzeug ist bereits in Ihrer Merkliste.")
    favorite = Favorite(user_id=user.id, vehicle_id=payload.vehicle_id)
    db.add(favorite)
    db.add(ListingEvent(vehicle_id=vehicle.id, user_id=user.id, event_type="favorite"))
    db.commit()
    db.refresh(favorite)
    favorite = db.scalar(
        select(Favorite).where(Favorite.id == favorite.id).options(*_LOAD)
    )
    return FavoriteOut(
        id=favorite.id,
        vehicle=vehicle_card(favorite.vehicle, {favorite.vehicle_id}),
        created_at=favorite.created_at,
    )


@router.delete("/{vehicle_id}", response_model=Message)
def remove_favorite(
    vehicle_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Message:
    favorite = db.scalar(
        select(Favorite).where(
            Favorite.user_id == user.id, Favorite.vehicle_id == vehicle_id
        )
    )
    if favorite is None:
        raise AppError(404, "favorite_not_found", "Dieses Fahrzeug ist nicht in Ihrer Merkliste.")
    db.delete(favorite)
    db.commit()
    return Message(message="Fahrzeug aus der Merkliste entfernt.")
