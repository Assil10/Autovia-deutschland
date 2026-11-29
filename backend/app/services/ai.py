"""AUTOVIA AI.

Two providers share the same contract:

* ``openai`` – optional, used only when ``OPENAI_API_KEY`` is configured. The
  model may call backend-controlled tools; it never sees raw SQL and every ID it
  returns is re-validated against the database.
* ``local`` – deterministic German query understanding + database search. This
  keeps the marketplace fully functional without any external service.
"""

from __future__ import annotations

import json
import re
import uuid
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.constants import BODY_TYPES, FUEL_TYPES, GERMAN_CITIES
from app.models import AiConversation, AiMessage, Dealer, Manufacturer, Model, Vehicle
from app.schemas.ai import AiChatOut, AiCriteria
from app.schemas.vehicle import VehicleCard
from app.services.serializers import dealer_out, vehicle_card, vehicle_detail
from app.services.vehicle_query import VehicleFilters, query_vehicles

SYSTEM_PROMPT = """Du bist AUTOVIA AI, der Fahrzeugberater des deutschen Automarktplatzes AUTOVIA.

Regeln:
- Antworte ausschließlich auf Deutsch, freundlich, präzise und ohne Marketing-Floskeln.
- Du darfst Fahrzeuge NUR über die bereitgestellten Tools suchen und abrufen.
- Erfinde niemals Fahrzeuge, Preise, Ausstattungen oder Verfügbarkeiten.
- Nenne nur Fahrzeuge, die ein Tool tatsächlich zurückgegeben hat, und erkläre kurz, warum sie passen.
- Wenn nichts passt, sage das offen und schlage sinnvolle Alternativen vor.
- Frage höchstens eine kurze Rückfrage, wenn wichtige Kriterien fehlen.
- Gib Preise in Euro und Entfernungen in Kilometern an."""

TOOLS: list[dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_vehicles",
            "description": "Sucht veröffentlichte Fahrzeuge in der AUTOVIA-Datenbank anhand strukturierter Kriterien.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Freitext, z. B. Modell oder Stichwort"},
                    "manufacturer": {"type": "string", "description": "Hersteller-Slug, z. B. bmw"},
                    "model": {"type": "string", "description": "Modell-Slug"},
                    "body_type": {"type": "string", "enum": BODY_TYPES},
                    "fuel_type": {"type": "string", "enum": FUEL_TYPES},
                    "transmission": {
                        "type": "string",
                        "enum": ["Automatik", "Schaltgetriebe", "Halbautomatik"],
                    },
                    "condition": {"type": "string", "enum": ["new", "used"]},
                    "price_min": {"type": "integer"},
                    "price_max": {"type": "integer"},
                    "mileage_max": {"type": "integer"},
                    "year_min": {"type": "integer"},
                    "power_min": {"type": "integer"},
                    "city": {"type": "string"},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 6},
                },
                "required": [],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_vehicle_details",
            "description": "Ruft die vollständigen Details eines Fahrzeugs anhand seiner ID ab.",
            "parameters": {
                "type": "object",
                "properties": {"vehicle_id": {"type": "string"}},
                "required": ["vehicle_id"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "compare_vehicles",
            "description": "Vergleicht zwei bis drei Fahrzeuge anhand ihrer IDs.",
            "parameters": {
                "type": "object",
                "properties": {
                    "vehicle_ids": {
                        "type": "array",
                        "items": {"type": "string"},
                        "minItems": 2,
                        "maxItems": 3,
                    }
                },
                "required": ["vehicle_ids"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_dealer_information",
            "description": "Ruft Informationen zu einem Händler anhand seines Slugs ab.",
            "parameters": {
                "type": "object",
                "properties": {"dealer_slug": {"type": "string"}},
                "required": ["dealer_slug"],
            },
        },
    },
]


# ---------------------------------------------------------------------------
# German query understanding (deterministic fallback)
# ---------------------------------------------------------------------------


def _to_int(value: str) -> int | None:
    cleaned = re.sub(r"[^\d]", "", value)
    return int(cleaned) if cleaned else None


def _find_amount(text: str, keywords: str, unit: str) -> int | None:
    pattern = rf"(?:{keywords})\s*(?:ca\.?\s*)?([\d][\d.,\s]{{2,}})\s*(?:{unit})"
    match = re.search(pattern, text, re.IGNORECASE)
    return _to_int(match.group(1)) if match else None


def _match_any(text: str, mapping: dict[str, str]) -> str | None:
    for needle, value in mapping.items():
        if re.search(rf"\b{re.escape(needle)}\b", text, re.IGNORECASE):
            return value
    return None


def parse_query(
    message: str,
    manufacturers: list[tuple[str, str]] | None = None,
    models: list[tuple[str, str]] | None = None,
) -> AiCriteria:
    """Extract structured criteria from natural German text."""
    text = message.lower().replace("ß", "ss")
    criteria = AiCriteria(query=message.strip())

    criteria.price_max = _find_amount(
        text, r"unter|bis\s*(?:zu)?|max(?:imal)?|höchstens|budget", r"€|euro|eur"
    )
    if criteria.price_max is None:
        criteria.price_max = _find_amount(text, r"für|um", r"€|euro|eur")
    criteria.price_min = _find_amount(text, r"ab|mindestens|ab\s*ca\.?", r"€|euro|eur")

    criteria.mileage_max = _find_amount(
        text,
        r"unter|bis\s*(?:zu)?|max(?:imal)?|weniger\s*als|höchstens|nicht\s*mehr\s*als",
        r"km|kilometer",
    )

    year = re.search(r"(?:ab|baujahr|jahrgang)\s*(20\d{2})", text)
    if year:
        criteria.year_min = int(year.group(1))
    newer = re.search(r"(20\d{2})\s*oder\s*(?:neuer|jünger)", text)
    if newer:
        criteria.year_min = int(newer.group(1))

    power = re.search(r"(?:ab|mindestens|über)\s*(\d{2,4})\s*ps", text)
    if power:
        criteria.power_min = int(power.group(1))

    fuel_map = {
        "elektro": "Elektro",
        "elektrisch": "Elektro",
        "e-auto": "Elektro",
        "strom": "Elektro",
        "diesel": "Diesel",
        "benzin": "Benzin",
        "plug-in": "Plug-in-Hybrid",
        "plugin": "Plug-in-Hybrid",
        "hybrid": "Hybrid",
        "autogas": "Gas",
        "lpg": "Gas",
        "cng": "Gas",
        "gas": "Gas",
    }
    criteria.fuel_type = _match_any(text, fuel_map)

    if re.search(r"automatik|automatikgetriebe|automatisch", text):
        criteria.transmission = "Automatik"
    elif re.search(r"schaltgetriebe|schalter|handschalter", text):
        criteria.transmission = "Schaltgetriebe"

    body_map = {
        "kombi": "Kombi",
        "suv": "SUV",
        "geländewagen": "SUV",
        "limousine": "Limousine",
        "coupé": "Coupé",
        "coupe": "Coupé",
        "cabrio": "Cabriolet",
        "cabriolet": "Cabriolet",
        "kleinwagen": "Kleinwagen",
        "van": "Van",
        "bulli": "Van",
        "pick-up": "Pick-up",
        "pickup": "Pick-up",
        "sportwagen": "Sportwagen",
    }
    criteria.body_type = _match_any(text, body_map)
    if criteria.body_type is None and re.search(r"familie|familien|platz\s*für", text):
        criteria.body_type = "Kombi"

    if re.search(r"neuwagen|\bneu\b|fabrikneu", text):
        criteria.condition = "new"
    elif re.search(r"gebrauchtwagen|gebraucht|jahreswagen", text):
        criteria.condition = "used"

    if manufacturers:
        for name, slug in sorted(manufacturers, key=lambda x: len(x[0]), reverse=True):
            if re.search(rf"\b{re.escape(name.lower())}\b", text):
                criteria.manufacturer = slug
                break
    if models:
        for name, slug in sorted(models, key=lambda x: len(x[0]), reverse=True):
            if len(name) >= 2 and re.search(rf"\b{re.escape(name.lower())}\b", text):
                criteria.model = slug
                break

    for city, _postal, _lat, _lng in GERMAN_CITIES:
        if re.search(rf"\b{re.escape(city.lower())}\b", text):
            criteria.city = city
            break

    if criteria.query == "":
        criteria.query = None
    return criteria


def _criteria_to_filters(criteria: AiCriteria, limit: int = 4) -> VehicleFilters:
    return VehicleFilters(
        q=criteria.query if not any([
            criteria.manufacturer,
            criteria.model,
            criteria.body_type,
            criteria.fuel_type,
            criteria.transmission,
            criteria.condition,
            criteria.price_max,
            criteria.mileage_max,
            criteria.year_min,
        ]) else None,
        manufacturer=criteria.manufacturer,
        model=criteria.model,
        body_type=criteria.body_type,
        fuel_type=criteria.fuel_type,
        transmission=criteria.transmission,
        condition=criteria.condition,
        price_min=criteria.price_min,
        price_max=criteria.price_max,
        mileage_max=criteria.mileage_max,
        year_min=criteria.year_min,
        power_min=criteria.power_min,
        city=criteria.city,
        sort="relevance" if criteria.query else "newest",
        page=1,
        page_size=limit,
    )


def _criteria_summary(criteria: AiCriteria) -> list[str]:
    parts: list[str] = []
    if criteria.body_type:
        parts.append(criteria.body_type)
    if criteria.fuel_type:
        parts.append(criteria.fuel_type)
    if criteria.transmission:
        parts.append(criteria.transmission)
    if criteria.price_max:
        parts.append(f"bis {criteria.price_max:,.0f} €".replace(",", "."))
    if criteria.mileage_max:
        parts.append(f"bis {criteria.mileage_max:,.0f} km".replace(",", "."))
    if criteria.year_min:
        parts.append(f"ab Baujahr {criteria.year_min}")
    if criteria.power_min:
        parts.append(f"ab {criteria.power_min} PS")
    if criteria.city:
        parts.append(criteria.city)
    if criteria.condition:
        parts.append("Neuwagen" if criteria.condition == "new" else "Gebrauchtwagen")
    return parts


def _local_reply(criteria: AiCriteria, vehicles: list[VehicleCard], total: int) -> str:
    summary = _criteria_summary(criteria)
    intro = "Ich habe die AUTOVIA-Datenbank durchsucht"
    if summary:
        intro += " – Kriterien: " + ", ".join(summary)
    intro += "."

    if not vehicles:
        return (
            f"{intro} Leider habe ich aktuell kein passendes Fahrzeug gefunden. "
            "Versuchen Sie es mit einem etwas höheren Budget, einer größeren "
            "Kilometerlaufleistung oder einer anderen Fahrzeugklasse."
        )

    amount_label = "ein passendes Inserat" if total == 1 else f"{total} passende Inserate"
    highlight = "hier der Treffer:" if total == 1 else "hier die besten Treffer:"
    lines = [f"{intro} Ich habe {amount_label} gefunden, {highlight}"]
    for vehicle in vehicles[:3]:
        reasons = []
        if criteria.price_max:
            reasons.append("liegt im Budget")
        if criteria.mileage_max:
            reasons.append("unter der gewünschten Laufleistung")
        if criteria.body_type:
            reasons.append(f"ist ein {criteria.body_type}")
        if criteria.transmission:
            reasons.append(criteria.transmission)
        reason_text = ", ".join(reasons) if reasons else "passt zu Ihrer Anfrage"
        lines.append(
            f"• {vehicle.title} – {vehicle.price:,.0f} €, {vehicle.mileage_km:,.0f} km, "
            f"{vehicle.power_ps} PS ({reason_text}).".replace(",", ".")
        )
    lines.append("Möchten Sie die Auswahl weiter eingrenzen oder ein Fahrzeug vergleichen?")
    return "\n".join(lines)


def _suggestions(criteria: AiCriteria) -> list[str]:
    suggestions = []
    if not criteria.price_max:
        suggestions.append("Unter 30.000 €")
    if not criteria.fuel_type:
        suggestions.append("Mit Automatik")
    if not criteria.body_type:
        suggestions.append("Als Kombi")
    suggestions.append("Elektro bis 40.000 €")
    suggestions.append("Neuwagen mit Garantie")
    return suggestions[:4]


# ---------------------------------------------------------------------------
# Database tools
# ---------------------------------------------------------------------------


def _vehicle_ids_from_rows(rows: list[VehicleCard]) -> list[str]:
    return [str(v.id) for v in rows]


def _tool_search(db: Session, args: dict[str, Any], favorite_ids: set[uuid.UUID]) -> dict:
    limit = min(int(args.get("limit") or 4), 6)
    criteria = AiCriteria(
        query=args.get("query"),
        manufacturer=args.get("manufacturer"),
        model=args.get("model"),
        body_type=args.get("body_type"),
        fuel_type=args.get("fuel_type"),
        transmission=args.get("transmission"),
        condition=args.get("condition"),
        price_min=args.get("price_min"),
        price_max=args.get("price_max"),
        mileage_max=args.get("mileage_max"),
        year_min=args.get("year_min"),
        power_min=args.get("power_min"),
        city=args.get("city"),
    )
    filters = _criteria_to_filters(criteria, limit=limit)
    rows, total, _ = query_vehicles(db, filters, favorite_ids)
    payload = {
        "total": total,
        "criteria": criteria.model_dump(exclude_none=True),
        "vehicles": [
            {
                "id": str(v.id),
                "title": v.title,
                "price": v.price,
                "mileage_km": v.mileage_km,
                "fuel_type": v.fuel_type,
                "transmission": v.transmission,
                "power_ps": v.power_ps,
                "city": v.location_city,
                "dealer": v.dealer.name,
            }
            for v in rows
        ],
    }
    _tool_search.last_rows = rows  # type: ignore[attr-defined]
    _tool_search.last_criteria = criteria  # type: ignore[attr-defined]
    return payload


def _tool_details(db: Session, args: dict[str, Any], favorite_ids: set[uuid.UUID]) -> dict:
    try:
        vehicle_id = uuid.UUID(str(args.get("vehicle_id")))
    except (ValueError, TypeError):
        return {"error": "Ungültige Fahrzeug-ID."}
    vehicle = db.scalar(
        select(Vehicle)
        .where(Vehicle.id == vehicle_id, Vehicle.status.in_(("published", "reserved")))
        .options(
            selectinload(Vehicle.manufacturer),
            selectinload(Vehicle.model),
            selectinload(Vehicle.dealer),
            selectinload(Vehicle.images),
            selectinload(Vehicle.feature_links),
        )
    )
    if not vehicle:
        return {"error": "Fahrzeug nicht gefunden oder nicht verfügbar."}
    detail = vehicle_detail(vehicle, favorite_ids)
    return {
        "id": str(detail.id),
        "title": detail.title,
        "price": detail.price,
        "mileage_km": detail.mileage_km,
        "first_registration": str(detail.first_registration) if detail.first_registration else None,
        "fuel_type": detail.fuel_type,
        "transmission": detail.transmission,
        "power_ps": detail.power_ps,
        "features": [f.name for f in detail.features][:12],
        "dealer": detail.dealer.name,
        "city": detail.location_city,
        "description": (detail.description or "")[:600],
    }


def _tool_compare(db: Session, args: dict[str, Any], favorite_ids: set[uuid.UUID]) -> dict:
    ids: list[uuid.UUID] = []
    for raw in (args.get("vehicle_ids") or [])[:3]:
        try:
            ids.append(uuid.UUID(str(raw)))
        except (ValueError, TypeError):
            continue
    if len(ids) < 2:
        return {"error": "Bitte mindestens zwei gültige Fahrzeug-IDs angeben."}
    vehicles = list(
        db.scalars(
            select(Vehicle)
            .where(Vehicle.id.in_(ids), Vehicle.status.in_(("published", "reserved")))
            .options(
                selectinload(Vehicle.manufacturer),
                selectinload(Vehicle.model),
                selectinload(Vehicle.dealer),
                selectinload(Vehicle.images),
            )
        )
    )
    return {
        "vehicles": [
            {
                "id": str(v.id),
                "title": v.title,
                "price": v.price_cents // 100,
                "mileage_km": v.mileage_km,
                "power_ps": v.power_ps,
                "fuel_type": v.fuel_type,
                "transmission": v.transmission,
            }
            for v in vehicles
        ]
    }


def _tool_dealer(db: Session, args: dict[str, Any]) -> dict:
    slug = str(args.get("dealer_slug") or "")
    dealer = db.scalar(select(Dealer).where(Dealer.slug == slug))
    if not dealer:
        return {"error": "Händler nicht gefunden."}
    payload = dealer_out(dealer).model_dump()
    payload["id"] = str(payload["id"])
    return payload


def _execute_tool(
    db: Session, name: str, args: dict[str, Any], favorite_ids: set[uuid.UUID]
) -> dict:
    if name == "search_vehicles":
        return _tool_search(db, args, favorite_ids)
    if name == "get_vehicle_details":
        return _tool_details(db, args, favorite_ids)
    if name == "compare_vehicles":
        return _tool_compare(db, args, favorite_ids)
    if name == "get_dealer_information":
        return _tool_dealer(db, args)
    return {"error": "Unbekanntes Tool."}


# ---------------------------------------------------------------------------
# OpenAI-compatible provider
# ---------------------------------------------------------------------------


def _openai_chat(
    db: Session,
    message: str,
    history: list[dict[str, str]],
    favorite_ids: set[uuid.UUID],
) -> tuple[str, list[VehicleCard], AiCriteria] | None:
    if not settings.openai_api_key:
        return None

    messages: list[dict[str, Any]] = [{"role": "system", "content": SYSTEM_PROMPT}]
    messages.extend(history[-8:])
    messages.append({"role": "user", "content": message})

    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    url = settings.openai_base_url.rstrip("/") + "/chat/completions"
    collected: list[VehicleCard] = []
    criteria = AiCriteria(query=message)
    reply = ""

    try:
        with httpx.Client(timeout=40) as client:
            for _ in range(4):
                response = client.post(
                    url,
                    headers=headers,
                    json={
                        "model": settings.openai_model,
                        "messages": messages,
                        "tools": TOOLS,
                        "tool_choice": "auto",
                        "temperature": 0.2,
                    },
                )
                response.raise_for_status()
                choice = response.json()["choices"][0]["message"]
                messages.append(choice)
                tool_calls = choice.get("tool_calls") or []
                if not tool_calls:
                    reply = choice.get("content") or ""
                    break
                for call in tool_calls:
                    function = call.get("function", {})
                    name = function.get("name", "")
                    try:
                        args = json.loads(function.get("arguments") or "{}")
                    except json.JSONDecodeError:
                        args = {}
                    result = _execute_tool(db, name, args, favorite_ids)
                    if name == "search_vehicles":
                        collected = list(getattr(_tool_search, "last_rows", []))
                        criteria = getattr(_tool_search, "last_criteria", criteria)
                    messages.append(
                        {
                            "role": "tool",
                            "tool_call_id": call.get("id", ""),
                            "content": json.dumps(result, ensure_ascii=False),
                        }
                    )
            else:
                reply = reply or "Ich konnte die Anfrage nicht abschließen."
    except (httpx.HTTPError, KeyError, IndexError, ValueError):
        return None

    if not reply:
        reply = _local_reply(criteria, collected, len(collected))
    return reply, collected, criteria


# ---------------------------------------------------------------------------
# Public entrypoint
# ---------------------------------------------------------------------------


def chat(
    db: Session,
    message: str,
    conversation_id: uuid.UUID | None,
    user_id: uuid.UUID | None,
    favorite_ids: set[uuid.UUID] | None = None,
) -> AiChatOut:
    favorites = favorite_ids or set()

    conversation: AiConversation | None = None
    if conversation_id:
        conversation = db.scalar(
            select(AiConversation).where(AiConversation.id == conversation_id)
        )
        if conversation and user_id and conversation.user_id not in (None, user_id):
            conversation = None

    if conversation is None:
        conversation = AiConversation(
            user_id=user_id, title=message.strip()[:80] or "Neue Beratung"
        )
        db.add(conversation)
        db.flush()

    history_rows = list(
        db.scalars(
            select(AiMessage)
            .where(AiMessage.conversation_id == conversation.id)
            .order_by(AiMessage.created_at.asc())
        )
    )
    history = [
        {"role": row.role, "content": row.content}
        for row in history_rows
        if row.role in ("user", "assistant")
    ]

    manufacturers = [
        (name, slug) for name, slug in db.execute(select(Manufacturer.name, Manufacturer.slug)).all()
    ]
    models = [(name, slug) for name, slug in db.execute(select(Model.name, Model.slug)).all()]

    result = _openai_chat(db, message, history, favorites)
    provider = "openai"
    if result is None:
        provider = "local"
        criteria = parse_query(message, manufacturers, models)
        filters = _criteria_to_filters(criteria, limit=4)
        rows, total, _ = query_vehicles(db, filters, favorites)
        reply = _local_reply(criteria, rows, total)
        vehicles = rows
    else:
        reply, vehicles, criteria = result

    db.add(AiMessage(conversation_id=conversation.id, role="user", content=message))
    db.add(
        AiMessage(
            conversation_id=conversation.id,
            role="assistant",
            content=reply,
            payload_json=json.dumps(
                {
                    "vehicle_ids": _vehicle_ids_from_rows(vehicles),
                    "criteria": criteria.model_dump(exclude_none=True),
                },
                ensure_ascii=False,
            ),
        )
    )
    db.commit()

    return AiChatOut(
        conversation_id=conversation.id,
        reply=reply,
        vehicles=vehicles,
        criteria=criteria,
        suggestions=_suggestions(criteria),
        provider=provider,
    )
