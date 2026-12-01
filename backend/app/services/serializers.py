"""Convert ORM objects into API schemas with consistent formatting."""

from __future__ import annotations

import json
import uuid
from typing import Iterable

from app.models import Dealer, Vehicle
from app.schemas.dealer import DealerOut
from app.schemas.vehicle import (
    DealerBrief,
    FeatureOut,
    ManufacturerBrief,
    ModelOut,
    VehicleCard,
    VehicleDetail,
    VehicleImageOut,
)


def parse_hours(raw: str | None) -> dict[str, str]:
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return {str(k): str(v) for k, v in data.items()} if isinstance(data, dict) else {}
    except (ValueError, TypeError):
        return {}


def dealer_brief(dealer: Dealer) -> DealerBrief:
    return DealerBrief(
        id=dealer.id,
        name=dealer.name,
        slug=dealer.slug,
        logo_url=dealer.logo_url,
        city=dealer.city,
        postal_code=dealer.postal_code,
        phone=dealer.phone,
        rating=float(dealer.rating or 0),
        verification_status=dealer.verification_status,
    )


def dealer_out(dealer: Dealer, vehicle_count: int = 0) -> DealerOut:
    return DealerOut(
        id=dealer.id,
        name=dealer.name,
        slug=dealer.slug,
        logo_url=dealer.logo_url,
        description=dealer.description,
        street=dealer.street,
        postal_code=dealer.postal_code,
        city=dealer.city,
        phone=dealer.phone,
        email=dealer.email,
        website=dealer.website,
        opening_hours=parse_hours(dealer.opening_hours),
        verification_status=dealer.verification_status,
        rating=float(dealer.rating or 0),
        review_count=dealer.review_count,
        is_featured=dealer.is_featured,
        vehicle_count=vehicle_count,
    )


def _images(vehicle: Vehicle) -> list[VehicleImageOut]:
    return [
        VehicleImageOut(
            id=image.id,
            url=image.url,
            alt=image.alt,
            sort_order=image.sort_order,
            is_primary=image.is_primary,
            is_illustrative=image.is_illustrative,
        )
        for image in sorted(vehicle.images, key=lambda i: i.sort_order)
    ]


def _primary_image(vehicle: Vehicle) -> str | None:
    if not vehicle.images:
        return None
    primary = next((i for i in vehicle.images if i.is_primary), None)
    chosen = primary or sorted(vehicle.images, key=lambda i: i.sort_order)[0]
    return chosen.url


def vehicle_card(
    vehicle: Vehicle, favorite_ids: Iterable[uuid.UUID] | None = None
) -> VehicleCard:
    favorites = set(favorite_ids or [])
    images = _images(vehicle)
    registration = vehicle.first_registration
    market_price_cents = getattr(vehicle, "market_price_cents", None)
    return VehicleCard(
        id=vehicle.id,
        title=vehicle.title,
        variant=vehicle.variant,
        condition=vehicle.condition,
        price=vehicle.price_cents // 100,
        mileage_km=vehicle.mileage_km,
        first_registration=registration,
        registration_year=registration.year if registration else None,
        fuel_type=vehicle.fuel_type,
        transmission=vehicle.transmission,
        body_type=vehicle.body_type,
        power_ps=vehicle.power_ps,
        power_kw=vehicle.power_kw,
        location_city=vehicle.location_city,
        location_postal_code=vehicle.location_postal_code,
        manufacturer=ManufacturerBrief.model_validate(vehicle.manufacturer),
        model=ModelOut.model_validate(vehicle.model),
        dealer=dealer_brief(vehicle.dealer),
        primary_image=_primary_image(vehicle),
        images=images,
        is_featured=vehicle.is_featured,
        status=vehicle.status,
        created_at=vehicle.created_at,
        is_favorite=vehicle.id in favorites,
        is_illustrative=all(i.is_illustrative for i in vehicle.images) if images else True,
        market_price=market_price_cents // 100 if market_price_cents else None,
        below_market=bool(
            market_price_cents and vehicle.price_cents <= market_price_cents * 0.93
        ),
    )


def vehicle_detail(
    vehicle: Vehicle, favorite_ids: Iterable[uuid.UUID] | None = None
) -> VehicleDetail:
    card = vehicle_card(vehicle, favorite_ids)
    features = [
        FeatureOut.model_validate(link.feature)
        for link in vehicle.feature_links
        if link.feature is not None
    ]
    return VehicleDetail(
        **card.model_dump(),
        description=vehicle.description,
        engine_displacement_cc=vehicle.engine_displacement_cc,
        fuel_consumption_l=vehicle.fuel_consumption_l,
        co2_emissions_g=vehicle.co2_emissions_g,
        doors=vehicle.doors,
        seats=vehicle.seats,
        color=vehicle.color,
        features=sorted(features, key=lambda f: (f.category, f.name)),
        views_count=vehicle.views_count,
        published_at=vehicle.published_at,
    )
