"""Administrator workspace. Every endpoint requires the admin role."""

from __future__ import annotations

import uuid
from collections import Counter
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import require_roles
from app.core.errors import AppError
from app.db.session import get_db
from app.models import (
    Dealer,
    Favorite,
    Inquiry,
    Manufacturer,
    Model,
    Report,
    User,
    Vehicle,
)
from app.schemas.admin import (
    AdminOverview,
    AdminUserOut,
    ManufacturerIn,
    ModelIn,
    UserStatusUpdate,
    VehicleModerationUpdate,
)
from app.schemas.common import Message
from app.schemas.dealer import DealerAdminOut, DealerRejectIn

router = APIRouter(
    prefix="/admin", tags=["admin"], dependencies=[Depends(require_roles("admin"))]
)


def _monthly_counts(db: Session, column, months: int = 8) -> list[dict]:
    now = datetime.now(timezone.utc)
    start = (now.replace(day=1) - timedelta(days=31 * (months - 1))).replace(day=1)
    rows = db.execute(
        select(column).where(column >= start.replace(tzinfo=None))
    ).all()
    buckets: Counter[str] = Counter()
    for (value,) in rows:
        if value is None:
            continue
        buckets[value.strftime("%Y-%m")] += 1
    result = []
    cursor = start
    for _ in range(months):
        key = cursor.strftime("%Y-%m")
        result.append({"month": key, "label": cursor.strftime("%b %y"), "count": buckets.get(key, 0)})
        cursor = (cursor.replace(day=28) + timedelta(days=5)).replace(day=1)
    return result


@router.get("/overview", response_model=AdminOverview)
def overview(db: Session = Depends(get_db)) -> AdminOverview:
    def count(model) -> int:
        return int(db.scalar(select(func.count()).select_from(model)) or 0)

    users_total = count(User)
    customers_total = int(
        db.scalar(select(func.count()).where(User.role == "customer")) or 0
    )
    dealers_total = count(Dealer)
    dealers_pending = int(
        db.scalar(
            select(func.count()).where(Dealer.verification_status == "pending")
        )
        or 0
    )
    vehicles_total = count(Vehicle)
    vehicles_published = int(
        db.scalar(select(func.count()).where(Vehicle.status == "published")) or 0
    )
    vehicles_sold = int(
        db.scalar(select(func.count()).where(Vehicle.status == "sold")) or 0
    )
    inquiries_total = count(Inquiry)
    inquiries_new = int(
        db.scalar(select(func.count()).where(Inquiry.status == "new")) or 0
    )
    favorites_total = count(Favorite)
    views_total = int(db.scalar(select(func.coalesce(func.sum(Vehicle.views_count), 0))) or 0)
    open_reports = int(
        db.scalar(select(func.count()).where(Report.status == "open")) or 0
    )

    top_manufacturers = [
        {"name": name, "count": int(total)}
        for name, total in db.execute(
            select(Manufacturer.name, func.count(Vehicle.id))
            .join(Vehicle, Vehicle.manufacturer_id == Manufacturer.id)
            .where(Vehicle.status.in_(("published", "reserved")))
            .group_by(Manufacturer.name)
            .order_by(func.count(Vehicle.id).desc())
            .limit(6)
        ).all()
    ]
    top_dealers = [
        {"name": name, "count": int(total)}
        for name, total in db.execute(
            select(Dealer.name, func.count(Vehicle.id))
            .join(Vehicle, Vehicle.dealer_id == Dealer.id)
            .where(Vehicle.status.in_(("published", "reserved")))
            .group_by(Dealer.name)
            .order_by(func.count(Vehicle.id).desc())
            .limit(6)
        ).all()
    ]

    return AdminOverview(
        users_total=users_total,
        customers_total=customers_total,
        dealers_total=dealers_total,
        dealers_pending=dealers_pending,
        vehicles_total=vehicles_total,
        vehicles_published=vehicles_published,
        vehicles_sold=vehicles_sold,
        inquiries_total=inquiries_total,
        inquiries_new=inquiries_new,
        favorites_total=favorites_total,
        views_total=views_total,
        open_reports=open_reports,
        monthly_listings=_monthly_counts(db, Vehicle.created_at),
        monthly_inquiries=_monthly_counts(db, Inquiry.created_at),
        top_manufacturers=top_manufacturers,
        top_dealers=top_dealers,
    )


@router.get("/users")
def list_users(
    role: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(User).where(User.deleted_at.is_(None))
    if role:
        stmt = stmt.where(User.role == role)
    if q:
        stmt = stmt.where(User.email.ilike(f"%{q}%") | User.full_name.ilike(f"%{q}%"))
    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    users = list(
        db.scalars(
            stmt.options(selectinload(User.dealer))
            .order_by(User.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    items = [
        AdminUserOut(
            id=u.id,
            email=u.email,
            full_name=u.full_name,
            role=u.role,
            is_active=u.is_active,
            created_at=u.created_at,
            dealer_name=u.dealer.name if u.dealer else None,
            dealer_status=u.dealer.verification_status if u.dealer else None,
        ).model_dump()
        for u in users
    ]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.patch("/users/{user_id}/status", response_model=Message)
def set_user_status(
    user_id: uuid.UUID,
    payload: UserStatusUpdate,
    admin: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> Message:
    user = db.get(User, user_id)
    if user is None:
        raise AppError(404, "user_not_found", "Benutzer nicht gefunden.")
    if user.id == admin.id:
        raise AppError(400, "cannot_disable_self", "Sie können Ihr eigenes Konto nicht deaktivieren.")
    user.is_active = payload.is_active
    db.commit()
    return Message(message="Benutzerstatus aktualisiert.")


@router.get("/dealers", response_model=list[DealerAdminOut])
def list_dealers(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    db: Session = Depends(get_db),
) -> list[DealerAdminOut]:
    stmt = select(Dealer).where(Dealer.deleted_at.is_(None)).options(selectinload(Dealer.user))
    if status:
        stmt = stmt.where(Dealer.verification_status == status)
    if q:
        stmt = stmt.where(Dealer.name.ilike(f"%{q}%") | Dealer.city.ilike(f"%{q}%"))
    dealers = list(db.scalars(stmt.order_by(Dealer.created_at.desc())))
    counts = dict(
        db.execute(
            select(Vehicle.dealer_id, func.count(Vehicle.id)).group_by(Vehicle.dealer_id)
        ).all()
    )
    return [
        DealerAdminOut(
            id=d.id,
            name=d.name,
            slug=d.slug,
            logo_url=d.logo_url,
            description=d.description,
            street=d.street,
            postal_code=d.postal_code,
            city=d.city,
            phone=d.phone,
            email=d.email,
            website=d.website,
            opening_hours={},
            verification_status=d.verification_status,
            rating=float(d.rating or 0),
            review_count=d.review_count,
            is_featured=d.is_featured,
            vehicle_count=int(counts.get(d.id, 0)),
            owner_email=d.user.email if d.user else None,
            owner_name=d.user.full_name if d.user else None,
            created_at=d.created_at,
            rejection_reason=d.rejection_reason,
        )
        for d in dealers
    ]


@router.post("/dealers/{dealer_id}/approve", response_model=Message)
def approve_dealer(
    dealer_id: uuid.UUID, db: Session = Depends(get_db)
) -> Message:
    dealer = db.get(Dealer, dealer_id)
    if dealer is None:
        raise AppError(404, "dealer_not_found", "Händler nicht gefunden.")
    dealer.verification_status = "approved"
    dealer.rejection_reason = None
    db.commit()
    return Message(message="Händler wurde freigegeben.")


@router.post("/dealers/{dealer_id}/reject", response_model=Message)
def reject_dealer(
    dealer_id: uuid.UUID, payload: DealerRejectIn, db: Session = Depends(get_db)
) -> Message:
    dealer = db.get(Dealer, dealer_id)
    if dealer is None:
        raise AppError(404, "dealer_not_found", "Händler nicht gefunden.")
    dealer.verification_status = "rejected"
    dealer.rejection_reason = payload.reason
    db.commit()
    return Message(message="Händler wurde abgelehnt.")


@router.get("/vehicles")
def list_vehicles(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(Vehicle).where(Vehicle.deleted_at.is_(None))
    if status:
        stmt = stmt.where(Vehicle.status == status)
    if q:
        stmt = stmt.where(Vehicle.title.ilike(f"%{q}%"))
    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    vehicles = list(
        db.scalars(
            stmt.options(
                selectinload(Vehicle.dealer),
                selectinload(Vehicle.images),
                selectinload(Vehicle.manufacturer),
            )
            .order_by(Vehicle.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    items = []
    for v in vehicles:
        primary = next((i for i in v.images if i.is_primary), None)
        items.append(
            {
                "id": str(v.id),
                "title": v.title,
                "dealer_name": v.dealer.name,
                "price": v.price_cents // 100,
                "status": v.status,
                "condition": v.condition,
                "views_count": v.views_count,
                "created_at": v.created_at.isoformat(),
                "primary_image": primary.url if primary else None,
            }
        )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.patch("/vehicles/{vehicle_id}/status", response_model=Message)
def moderate_vehicle(
    vehicle_id: uuid.UUID,
    payload: VehicleModerationUpdate,
    db: Session = Depends(get_db),
) -> Message:
    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Fahrzeug nicht gefunden.")
    vehicle.status = payload.status
    db.commit()
    return Message(message="Inserat moderiert.")


@router.get("/reports")
def list_reports(
    status: str | None = Query(default=None), db: Session = Depends(get_db)
) -> list[dict]:
    stmt = select(Report).options(selectinload(Report.vehicle)).order_by(Report.created_at.desc())
    if status:
        stmt = stmt.where(Report.status == status)
    rows = list(db.scalars(stmt))
    return [
        {
            "id": str(r.id),
            "vehicle_id": str(r.vehicle_id) if r.vehicle_id else None,
            "vehicle_title": r.vehicle.title if r.vehicle else None,
            "reason": r.reason,
            "details": r.details,
            "status": r.status,
            "created_at": r.created_at.isoformat(),
        }
        for r in rows
    ]


@router.patch("/reports/{report_id}", response_model=Message)
def resolve_report(
    report_id: uuid.UUID,
    status: str = Query(pattern="^(open|resolved|dismissed)$"),
    db: Session = Depends(get_db),
) -> Message:
    report = db.get(Report, report_id)
    if report is None:
        raise AppError(404, "report_not_found", "Meldung nicht gefunden.")
    report.status = status
    db.commit()
    return Message(message="Meldung aktualisiert.")


@router.get("/manufacturers", response_model=list[dict])
def admin_manufacturers(db: Session = Depends(get_db)) -> list[dict]:
    counts = dict(
        db.execute(
            select(Vehicle.manufacturer_id, func.count(Vehicle.id)).group_by(Vehicle.manufacturer_id)
        ).all()
    )
    rows = list(db.scalars(select(Manufacturer).order_by(Manufacturer.name)))
    return [
        {
            "id": str(m.id),
            "name": m.name,
            "slug": m.slug,
            "country": m.country,
            "logo_url": m.logo_url,
            "is_popular": m.is_popular,
            "vehicle_count": int(counts.get(m.id, 0)),
        }
        for m in rows
    ]


@router.post("/manufacturers", status_code=201)
def create_manufacturer(payload: ManufacturerIn, db: Session = Depends(get_db)) -> dict:
    if db.scalar(select(Manufacturer).where(Manufacturer.slug == payload.slug)):
        raise AppError(409, "slug_taken", "Dieser Slug ist bereits vergeben.")
    manufacturer = Manufacturer(**payload.model_dump())
    db.add(manufacturer)
    db.commit()
    db.refresh(manufacturer)
    return {"id": str(manufacturer.id), "name": manufacturer.name, "slug": manufacturer.slug}


@router.patch("/manufacturers/{manufacturer_id}")
def update_manufacturer(
    manufacturer_id: uuid.UUID, payload: ManufacturerIn, db: Session = Depends(get_db)
) -> dict:
    manufacturer = db.get(Manufacturer, manufacturer_id)
    if manufacturer is None:
        raise AppError(404, "manufacturer_not_found", "Hersteller nicht gefunden.")
    for field, value in payload.model_dump().items():
        setattr(manufacturer, field, value)
    db.commit()
    return {"id": str(manufacturer.id), "name": manufacturer.name, "slug": manufacturer.slug}


@router.delete("/manufacturers/{manufacturer_id}", response_model=Message)
def delete_manufacturer(
    manufacturer_id: uuid.UUID, db: Session = Depends(get_db)
) -> Message:
    manufacturer = db.get(Manufacturer, manufacturer_id)
    if manufacturer is None:
        raise AppError(404, "manufacturer_not_found", "Hersteller nicht gefunden.")
    used = db.scalar(
        select(func.count(Vehicle.id)).where(Vehicle.manufacturer_id == manufacturer_id)
    )
    if used:
        raise AppError(
            409, "manufacturer_in_use", "Hersteller kann nicht gelöscht werden, solange Fahrzeuge existieren."
        )
    db.delete(manufacturer)
    db.commit()
    return Message(message="Hersteller gelöscht.")


@router.get("/models")
def admin_models(
    manufacturer_id: uuid.UUID | None = Query(default=None), db: Session = Depends(get_db)
) -> list[dict]:
    stmt = select(Model).options(selectinload(Model.manufacturer)).order_by(Model.name)
    if manufacturer_id:
        stmt = stmt.where(Model.manufacturer_id == manufacturer_id)
    rows = list(db.scalars(stmt))
    return [
        {
            "id": str(m.id),
            "name": m.name,
            "slug": m.slug,
            "manufacturer_id": str(m.manufacturer_id),
            "manufacturer_name": m.manufacturer.name,
            "body_type": m.body_type,
        }
        for m in rows
    ]


@router.post("/models", status_code=201)
def create_model(payload: ModelIn, db: Session = Depends(get_db)) -> dict:
    if db.get(Manufacturer, payload.manufacturer_id) is None:
        raise AppError(404, "manufacturer_not_found", "Hersteller nicht gefunden.")
    model = Model(**payload.model_dump())
    db.add(model)
    db.commit()
    db.refresh(model)
    return {"id": str(model.id), "name": model.name, "slug": model.slug}


@router.delete("/models/{model_id}", response_model=Message)
def delete_model(model_id: uuid.UUID, db: Session = Depends(get_db)) -> Message:
    model = db.get(Model, model_id)
    if model is None:
        raise AppError(404, "model_not_found", "Modell nicht gefunden.")
    used = db.scalar(select(func.count(Vehicle.id)).where(Vehicle.model_id == model_id))
    if used:
        raise AppError(409, "model_in_use", "Modell kann nicht gelöscht werden, solange Fahrzeuge existieren.")
    db.delete(model)
    db.commit()
    return Message(message="Modell gelöscht.")


@router.get("/analytics")
def analytics(db: Session = Depends(get_db)) -> dict:
    by_fuel = [
        {"name": name, "count": int(total)}
        for name, total in db.execute(
            select(Vehicle.fuel_type, func.count(Vehicle.id))
            .where(Vehicle.status.in_(("published", "reserved")))
            .group_by(Vehicle.fuel_type)
            .order_by(func.count(Vehicle.id).desc())
        ).all()
    ]
    by_body = [
        {"name": name, "count": int(total)}
        for name, total in db.execute(
            select(Vehicle.body_type, func.count(Vehicle.id))
            .where(Vehicle.status.in_(("published", "reserved")))
            .group_by(Vehicle.body_type)
            .order_by(func.count(Vehicle.id).desc())
        ).all()
    ]
    price_stats = db.execute(
        select(func.avg(Vehicle.price_cents), func.min(Vehicle.price_cents), func.max(Vehicle.price_cents)).where(
            Vehicle.status.in_(("published", "reserved"))
        )
    ).one()
    return {
        "by_fuel": by_fuel,
        "by_body": by_body,
        "average_price": int((price_stats[0] or 0) / 100),
        "min_price": int((price_stats[1] or 0) / 100),
        "max_price": int((price_stats[2] or 0) / 100),
        "monthly_listings": _monthly_counts(db, Vehicle.created_at),
        "monthly_inquiries": _monthly_counts(db, Inquiry.created_at),
    }
