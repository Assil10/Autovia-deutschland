"""Public dealer directory."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_optional_user
from app.api.v1.vehicles import favorite_ids_for
from app.core.errors import AppError
from app.db.session import get_db
from app.models import Dealer, User, Vehicle
from app.schemas.dealer import DealerOut
from app.schemas.vehicle import SimilarVehicles
from app.services.serializers import dealer_out, vehicle_card
from app.services.vehicle_query import PUBLIC_STATUSES

router = APIRouter(prefix="/dealers", tags=["dealers"])


@router.get("", response_model=list[DealerOut])
def list_dealers(
    q: str | None = Query(default=None, max_length=120),
    city: str | None = Query(default=None, max_length=120),
    featured: bool | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[DealerOut]:
    stmt = (
        select(Dealer)
        .where(
            Dealer.verification_status == "approved",
            Dealer.deleted_at.is_(None),
        )
        .order_by(Dealer.is_featured.desc(), Dealer.rating.desc(), Dealer.name)
        .limit(limit)
    )
    if q:
        stmt = stmt.where(Dealer.name.ilike(f"%{q}%"))
    if city:
        stmt = stmt.where(Dealer.city.ilike(f"%{city}%"))
    if featured is not None:
        stmt = stmt.where(Dealer.is_featured.is_(featured))
    dealers = list(db.scalars(stmt))

    counts = dict(
        db.execute(
            select(Vehicle.dealer_id, func.count(Vehicle.id))
            .where(Vehicle.status.in_(PUBLIC_STATUSES))
            .group_by(Vehicle.dealer_id)
        ).all()
    )
    return [dealer_out(d, int(counts.get(d.id, 0))) for d in dealers]


@router.get("/{slug}", response_model=DealerOut)
def get_dealer(slug: str, db: Session = Depends(get_db)) -> DealerOut:
    dealer = db.scalar(select(Dealer).where(Dealer.slug == slug, Dealer.deleted_at.is_(None)))
    if dealer is None or dealer.verification_status != "approved":
        raise AppError(404, "dealer_not_found", "Dieser Händler wurde nicht gefunden.")
    count = db.scalar(
        select(func.count(Vehicle.id)).where(
            Vehicle.dealer_id == dealer.id, Vehicle.status.in_(PUBLIC_STATUSES)
        )
    )
    return dealer_out(dealer, int(count or 0))


@router.get("/{slug}/vehicles", response_model=SimilarVehicles)
def dealer_vehicles(
    slug: str,
    limit: int = Query(default=24, ge=1, le=60),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> SimilarVehicles:
    dealer = db.scalar(select(Dealer).where(Dealer.slug == slug))
    if dealer is None or dealer.verification_status != "approved":
        raise AppError(404, "dealer_not_found", "Dieser Händler wurde nicht gefunden.")
    vehicles = list(
        db.scalars(
            select(Vehicle)
            .where(Vehicle.dealer_id == dealer.id, Vehicle.status.in_(PUBLIC_STATUSES))
            .order_by(Vehicle.created_at.desc())
            .limit(limit)
        )
    )
    favorites = favorite_ids_for(db, user)
    return SimilarVehicles(items=[vehicle_card(v, favorites) for v in vehicles])
