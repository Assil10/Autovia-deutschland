"""Customer inquiries."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.errors import AppError
from app.db.session import get_db
from app.models import Inquiry, ListingEvent, User, Vehicle
from app.schemas.engagement import InquiryIn, InquiryOut, InquiryVehicleBrief
from app.services.serializers import vehicle_card
from app.services.vehicle_query import PUBLIC_STATUSES

router = APIRouter(prefix="/inquiries", tags=["inquiries"])


def inquiry_out(row: Inquiry) -> InquiryOut:
    vehicle_brief = None
    if row.vehicle:
        primary = next((i for i in row.vehicle.images if i.is_primary), None)
        vehicle_brief = InquiryVehicleBrief(
            id=row.vehicle.id,
            title=row.vehicle.title,
            price=row.vehicle.price_cents // 100,
            primary_image=primary.url if primary else None,
        )
    return InquiryOut(
        id=row.id,
        name=row.name,
        email=row.email,
        phone=row.phone,
        message=row.message,
        status=row.status,
        created_at=row.created_at,
        vehicle=vehicle_brief,
        dealer_name=row.dealer.name if row.dealer else None,
    )


@router.get("", response_model=list[InquiryOut])
def my_inquiries(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[InquiryOut]:
    rows = list(
        db.scalars(
            select(Inquiry)
            .where(Inquiry.user_id == user.id)
            .options(
                selectinload(Inquiry.vehicle).selectinload(Vehicle.images),
                selectinload(Inquiry.dealer),
            )
            .order_by(Inquiry.created_at.desc())
        )
    )
    return [inquiry_out(row) for row in rows]


@router.post("", response_model=InquiryOut, status_code=201)
def create_inquiry(
    payload: InquiryIn,
    vehicle_id: uuid.UUID,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> InquiryOut:
    vehicle = db.scalar(
        select(Vehicle)
        .where(Vehicle.id == vehicle_id, Vehicle.status.in_(PUBLIC_STATUSES))
        .options(selectinload(Vehicle.dealer), selectinload(Vehicle.images))
    )
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Dieses Fahrzeug wurde nicht gefunden.")
    row = Inquiry(
        vehicle_id=vehicle.id,
        dealer_id=vehicle.dealer_id,
        user_id=user.id if user else None,
        name=payload.name.strip(),
        email=payload.email.lower(),
        phone=payload.phone,
        message=payload.message.strip(),
        status="new",
    )
    db.add(row)
    db.add(
        ListingEvent(
            vehicle_id=vehicle.id, user_id=user.id if user else None, event_type="inquiry"
        )
    )
    db.commit()
    db.refresh(row)
    return inquiry_out(row)
