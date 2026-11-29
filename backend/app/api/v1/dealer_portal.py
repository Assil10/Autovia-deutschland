"""Authenticated dealer workspace.

Every query is scoped to the dealer that owns the authenticated user. A dealer
can never read or modify another dealership's listings or inquiries.
"""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_dealer, get_current_user
from app.core.config import settings
from app.core.errors import AppError
from app.db.session import get_db
from app.models import (
    Dealer,
    DealerDocument,
    Feature,
    Inquiry,
    Manufacturer,
    Model,
    User,
    Vehicle,
    VehicleFeature,
    VehicleImage,
)
from app.schemas.common import Message
from app.schemas.dealer import DealerOut, DealerProfileUpdate
from app.schemas.engagement import InquiryOut, InquiryStatusUpdate
from app.schemas.vehicle import VehicleCreate, VehicleDetail, VehicleUpdate
from app.services.serializers import dealer_out, parse_hours, vehicle_detail

router = APIRouter(prefix="/dealer", tags=["dealer"])

ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}


def _detail_query():
    return select(Vehicle).options(
        selectinload(Vehicle.manufacturer),
        selectinload(Vehicle.model),
        selectinload(Vehicle.dealer),
        selectinload(Vehicle.images),
        selectinload(Vehicle.feature_links).selectinload(VehicleFeature.feature),
    )


def _own_vehicle(db: Session, dealer: Dealer, vehicle_id: uuid.UUID) -> Vehicle:
    vehicle = db.scalar(
        _detail_query().where(Vehicle.id == vehicle_id, Vehicle.dealer_id == dealer.id)
    )
    if vehicle is None:
        raise AppError(404, "vehicle_not_found", "Inserat nicht gefunden.")
    return vehicle


def _row(vehicle: Vehicle) -> dict:
    primary = next((i for i in vehicle.images if i.is_primary), None)
    if primary is None and vehicle.images:
        primary = sorted(vehicle.images, key=lambda i: i.sort_order)[0]
    return {
        "id": str(vehicle.id),
        "title": vehicle.title,
        "variant": vehicle.variant,
        "price": vehicle.price_cents // 100,
        "mileage_km": vehicle.mileage_km,
        "condition": vehicle.condition,
        "status": vehicle.status,
        "views_count": vehicle.views_count,
        "primary_image": primary.url if primary else None,
        "created_at": vehicle.created_at.isoformat(),
        "manufacturer": vehicle.manufacturer.name,
        "model": vehicle.model.name,
        "location_city": vehicle.location_city,
    }


def _require_approved(dealer: Dealer) -> None:
    if dealer.verification_status != "approved":
        raise AppError(
            403,
            "dealer_not_approved",
            "Ihr Händlerkonto ist noch nicht freigegeben. Sie können Inserate als Entwurf speichern.",
        )


@router.get("/dashboard")
def dashboard(
    dealer: Dealer = Depends(get_current_dealer), db: Session = Depends(get_db)
) -> dict:
    status_counts = dict(
        db.execute(
            select(Vehicle.status, func.count(Vehicle.id))
            .where(Vehicle.dealer_id == dealer.id)
            .group_by(Vehicle.status)
        ).all()
    )
    views = db.scalar(
        select(func.coalesce(func.sum(Vehicle.views_count), 0)).where(
            Vehicle.dealer_id == dealer.id
        )
    )
    inquiries_total = db.scalar(
        select(func.count(Inquiry.id)).where(Inquiry.dealer_id == dealer.id)
    )
    inquiries_new = db.scalar(
        select(func.count(Inquiry.id)).where(
            Inquiry.dealer_id == dealer.id, Inquiry.status == "new"
        )
    )
    recent_inquiries = list(
        db.scalars(
            select(Inquiry)
            .where(Inquiry.dealer_id == dealer.id)
            .options(selectinload(Inquiry.vehicle))
            .order_by(Inquiry.created_at.desc())
            .limit(5)
        )
    )
    recent_vehicles = list(
        db.scalars(
            select(Vehicle)
            .where(Vehicle.dealer_id == dealer.id)
            .options(selectinload(Vehicle.images))
            .order_by(Vehicle.created_at.desc())
            .limit(5)
        )
    )
    return {
        "dealer": {
            "id": str(dealer.id),
            "name": dealer.name,
            "slug": dealer.slug,
            "verification_status": dealer.verification_status,
            "rating": float(dealer.rating or 0),
        },
        "stats": {
            "published": int(status_counts.get("published", 0)),
            "draft": int(status_counts.get("draft", 0)),
            "reserved": int(status_counts.get("reserved", 0)),
            "sold": int(status_counts.get("sold", 0)),
            "archived": int(status_counts.get("archived", 0)),
            "total": int(sum(status_counts.values())),
            "views": int(views or 0),
            "inquiries_total": int(inquiries_total or 0),
            "inquiries_new": int(inquiries_new or 0),
        },
        "recent_inquiries": [
            {
                "id": str(i.id),
                "name": i.name,
                "email": i.email,
                "message": i.message[:120],
                "status": i.status,
                "created_at": i.created_at.isoformat(),
                "vehicle_title": i.vehicle.title if i.vehicle else None,
            }
            for i in recent_inquiries
        ],
        "recent_vehicles": [_row(v) for v in recent_vehicles],
    }


@router.get("/profile", response_model=DealerOut)
def get_profile(
    dealer: Dealer = Depends(get_current_dealer), db: Session = Depends(get_db)
) -> DealerOut:
    count = db.scalar(select(func.count(Vehicle.id)).where(Vehicle.dealer_id == dealer.id))
    return dealer_out(dealer, int(count or 0))


@router.patch("/profile", response_model=DealerOut)
def update_profile(
    payload: DealerProfileUpdate,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> DealerOut:
    data = payload.model_dump(exclude_unset=True)
    if "opening_hours" in data and data["opening_hours"] is not None:
        data["opening_hours"] = json.dumps(data["opening_hours"], ensure_ascii=False)
    for field, value in data.items():
        if value is not None:
            setattr(dealer, field, value)
    db.commit()
    db.refresh(dealer)
    count = db.scalar(select(func.count(Vehicle.id)).where(Vehicle.dealer_id == dealer.id))
    return dealer_out(dealer, int(count or 0))


@router.post("/request-verification", response_model=DealerOut)
def request_verification(
    dealer: Dealer = Depends(get_current_dealer), db: Session = Depends(get_db)
) -> DealerOut:
    if dealer.verification_status == "approved":
        return dealer_out(dealer)
    dealer.verification_status = "pending"
    dealer.rejection_reason = None
    db.commit()
    db.refresh(dealer)
    return dealer_out(dealer)


@router.get("/vehicles")
def list_vehicles(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=60),
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(Vehicle).where(Vehicle.dealer_id == dealer.id)
    if status:
        stmt = stmt.where(Vehicle.status == status)
    if q:
        stmt = stmt.where(Vehicle.title.ilike(f"%{q}%"))
    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    vehicles = list(
        db.scalars(
            stmt.options(
                selectinload(Vehicle.images),
                selectinload(Vehicle.manufacturer),
                selectinload(Vehicle.model),
            )
            .order_by(Vehicle.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    return {
        "items": [_row(v) for v in vehicles],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.post("/vehicles", response_model=VehicleDetail, status_code=201)
def create_vehicle(
    payload: VehicleCreate,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    model = db.get(Model, payload.model_id)
    if model is None or model.manufacturer_id != payload.manufacturer_id:
        raise AppError(400, "invalid_model", "Das gewählte Modell gehört nicht zum Hersteller.")
    if payload.status == "published":
        _require_approved(dealer)

    vehicle = Vehicle(
        dealer_id=dealer.id,
        manufacturer_id=payload.manufacturer_id,
        model_id=payload.model_id,
        title=payload.title.strip(),
        variant=payload.variant,
        condition=payload.condition,
        price_cents=payload.price * 100,
        mileage_km=payload.mileage_km,
        first_registration=payload.first_registration,
        fuel_type=payload.fuel_type,
        transmission=payload.transmission,
        body_type=payload.body_type,
        power_ps=payload.power_ps,
        power_kw=payload.power_kw or round(payload.power_ps * 0.7355),
        engine_displacement_cc=payload.engine_displacement_cc,
        fuel_consumption_l=payload.fuel_consumption_l,
        co2_emissions_g=payload.co2_emissions_g,
        doors=payload.doors,
        seats=payload.seats,
        color=payload.color,
        description=payload.description,
        location_city=payload.location_city,
        location_postal_code=payload.location_postal_code,
        latitude=dealer.latitude,
        longitude=dealer.longitude,
        status=payload.status,
        is_featured=payload.is_featured,
        published_at=datetime.now(timezone.utc) if payload.status == "published" else None,
    )
    vehicle.feature_links = [
        VehicleFeature(feature_id=fid)
        for fid in dict.fromkeys(payload.feature_ids)
        if db.get(Feature, fid)
    ]
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


@router.get("/vehicles/{vehicle_id}", response_model=VehicleDetail)
def get_vehicle(
    vehicle_id: uuid.UUID,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    return vehicle_detail(_own_vehicle(db, dealer, vehicle_id))


@router.patch("/vehicles/{vehicle_id}", response_model=VehicleDetail)
def update_vehicle(
    vehicle_id: uuid.UUID,
    payload: VehicleUpdate,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    data = payload.model_dump(exclude_unset=True)

    if "manufacturer_id" in data or "model_id" in data:
        manufacturer_id = data.get("manufacturer_id", vehicle.manufacturer_id)
        model_id = data.get("model_id", vehicle.model_id)
        model = db.get(Model, model_id)
        if model is None or model.manufacturer_id != manufacturer_id:
            raise AppError(400, "invalid_model", "Das gewählte Modell gehört nicht zum Hersteller.")

    if "price" in data:
        vehicle.price_cents = int(data.pop("price")) * 100
    if "power_ps" in data and "power_kw" not in data:
        vehicle.power_kw = round(data["power_ps"] * 0.7355)
    feature_ids = data.pop("feature_ids", None)
    for field, value in data.items():
        setattr(vehicle, field, value)
    if feature_ids is not None:
        vehicle.feature_links = [
            VehicleFeature(feature_id=fid)
            for fid in dict.fromkeys(feature_ids)
            if db.get(Feature, fid)
        ]
    db.commit()
    db.refresh(vehicle)
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


@router.post("/vehicles/{vehicle_id}/status", response_model=Message)
def change_status(
    vehicle_id: uuid.UUID,
    status: str = Query(pattern="^(draft|published|reserved|sold|archived)$"),
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> Message:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    if status == "published":
        _require_approved(dealer)
        if not vehicle.images:
            raise AppError(
                400,
                "images_required",
                "Bitte laden Sie mindestens ein Bild hoch, bevor Sie das Inserat veröffentlichen.",
            )
        if vehicle.published_at is None:
            vehicle.published_at = datetime.now(timezone.utc)
    vehicle.status = status
    db.commit()
    return Message(message="Status aktualisiert.")


@router.delete("/vehicles/{vehicle_id}", response_model=Message)
def archive_vehicle(
    vehicle_id: uuid.UUID,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> Message:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    vehicle.status = "archived"
    vehicle.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Message(message="Inserat archiviert.")


# ---------------------------------------------------------------------------
# Images
# ---------------------------------------------------------------------------


async def _store_upload(file: UploadFile, subdir: str) -> tuple[str, int]:
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise AppError(
            400,
            "invalid_file_type",
            "Bitte laden Sie ein Bild im Format JPG, PNG oder WebP hoch.",
        )
    data = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(data) > max_bytes:
        raise AppError(400, "file_too_large", f"Die Datei darf maximal {settings.max_upload_mb} MB groß sein.")
    if len(data) < 100:
        raise AppError(400, "empty_file", "Die Datei ist leer.")
    extension = ALLOWED_IMAGE_TYPES[content_type]
    name = f"{uuid.uuid4().hex}{extension}"
    target_dir = settings.upload_dir / subdir
    target_dir.mkdir(parents=True, exist_ok=True)
    target = target_dir / name
    target.write_bytes(data)
    return f"/uploads/{subdir}/{name}", len(data)


@router.post("/vehicles/{vehicle_id}/images", response_model=VehicleDetail, status_code=201)
async def upload_images(
    vehicle_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    if len(files) > 12:
        raise AppError(400, "too_many_files", "Bitte laden Sie maximal 12 Bilder auf einmal hoch.")
    start = max((i.sort_order for i in vehicle.images), default=-1) + 1
    has_primary = any(i.is_primary for i in vehicle.images)
    for offset, file in enumerate(files):
        url, _size = await _store_upload(file, f"vehicles/{vehicle.id}")
        db.add(
            VehicleImage(
                vehicle_id=vehicle.id,
                url=url,
                alt=f"{vehicle.title} – Bild {start + offset + 1}",
                sort_order=start + offset,
                is_primary=(not has_primary and offset == 0),
                is_illustrative=False,
            )
        )
    db.commit()
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


@router.post("/vehicles/{vehicle_id}/images/order", response_model=VehicleDetail)
def reorder_images(
    vehicle_id: uuid.UUID,
    image_ids: list[uuid.UUID],
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    owned = {image.id: image for image in vehicle.images}
    if set(image_ids) - set(owned):
        raise AppError(400, "invalid_image", "Mindestens ein Bild gehört nicht zu diesem Inserat.")
    for index, image_id in enumerate(image_ids):
        owned[image_id].sort_order = index
    db.commit()
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


@router.post("/vehicles/{vehicle_id}/images/{image_id}/primary", response_model=VehicleDetail)
def set_primary_image(
    vehicle_id: uuid.UUID,
    image_id: uuid.UUID,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    if not any(image.id == image_id for image in vehicle.images):
        raise AppError(404, "image_not_found", "Bild nicht gefunden.")
    for image in vehicle.images:
        image.is_primary = image.id == image_id
    db.commit()
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


@router.delete("/vehicles/{vehicle_id}/images/{image_id}", response_model=VehicleDetail)
def delete_image(
    vehicle_id: uuid.UUID,
    image_id: uuid.UUID,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> VehicleDetail:
    vehicle = _own_vehicle(db, dealer, vehicle_id)
    image = next((i for i in vehicle.images if i.id == image_id), None)
    if image is None:
        raise AppError(404, "image_not_found", "Bild nicht gefunden.")
    was_primary = image.is_primary
    db.delete(image)
    db.flush()
    if was_primary:
        remaining = list(
            db.scalars(
                select(VehicleImage)
                .where(VehicleImage.vehicle_id == vehicle.id)
                .order_by(VehicleImage.sort_order)
            )
        )
        if remaining:
            remaining[0].is_primary = True
    db.commit()
    vehicle = db.scalar(_detail_query().where(Vehicle.id == vehicle.id))
    return vehicle_detail(vehicle)


# ---------------------------------------------------------------------------
# Inquiries
# ---------------------------------------------------------------------------


@router.get("/inquiries")
def list_inquiries(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=60),
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(Inquiry).where(Inquiry.dealer_id == dealer.id)
    if status:
        stmt = stmt.where(Inquiry.status == status)
    if q:
        stmt = stmt.where(
            Inquiry.name.ilike(f"%{q}%")
            | Inquiry.email.ilike(f"%{q}%")
            | Inquiry.message.ilike(f"%{q}%")
        )
    total = int(db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
    rows = list(
        db.scalars(
            stmt.options(selectinload(Inquiry.vehicle).selectinload(Vehicle.images))
            .order_by(Inquiry.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
    )
    items = []
    for row in rows:
        primary = next((i for i in row.vehicle.images if i.is_primary), None) if row.vehicle else None
        items.append(
            {
                "id": str(row.id),
                "name": row.name,
                "email": row.email,
                "phone": row.phone,
                "message": row.message,
                "status": row.status,
                "created_at": row.created_at.isoformat(),
                "vehicle_id": str(row.vehicle_id),
                "vehicle_title": row.vehicle.title if row.vehicle else None,
                "vehicle_price": (row.vehicle.price_cents // 100) if row.vehicle else None,
                "vehicle_image": primary.url if primary else None,
            }
        )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": (total + page_size - 1) // page_size,
    }


@router.patch("/inquiries/{inquiry_id}", response_model=InquiryOut)
def update_inquiry(
    inquiry_id: uuid.UUID,
    payload: InquiryStatusUpdate,
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> InquiryOut:
    row = db.scalar(
        select(Inquiry)
        .where(Inquiry.id == inquiry_id, Inquiry.dealer_id == dealer.id)
        .options(selectinload(Inquiry.vehicle), selectinload(Inquiry.dealer))
    )
    if row is None:
        raise AppError(404, "inquiry_not_found", "Anfrage nicht gefunden.")
    row.status = payload.status
    db.commit()
    from app.api.v1.inquiries import inquiry_out

    return inquiry_out(row)


# ---------------------------------------------------------------------------
# Documents / verification
# ---------------------------------------------------------------------------


@router.get("/documents")
def list_documents(
    dealer: Dealer = Depends(get_current_dealer), db: Session = Depends(get_db)
) -> list[dict]:
    rows = db.scalars(
        select(DealerDocument)
        .where(DealerDocument.dealer_id == dealer.id)
        .order_by(DealerDocument.created_at.desc())
    )
    return [
        {
            "id": str(row.id),
            "document_type": row.document_type,
            "file_url": row.file_url,
            "status": row.status,
            "note": row.note,
            "created_at": row.created_at.isoformat(),
        }
        for row in rows
    ]


@router.post("/documents", status_code=201)
async def upload_document(
    document_type: str = Query(min_length=2, max_length=60),
    file: UploadFile = File(...),
    dealer: Dealer = Depends(get_current_dealer),
    db: Session = Depends(get_db),
) -> dict:
    url, _size = await _store_upload(file, f"dealers/{dealer.id}/documents")
    row = DealerDocument(
        dealer_id=dealer.id,
        document_type=document_type,
        file_url=url,
        status="pending",
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return {
        "id": str(row.id),
        "document_type": row.document_type,
        "file_url": row.file_url,
        "status": row.status,
        "created_at": row.created_at.isoformat(),
    }
