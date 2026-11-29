"""Saved searches for authenticated customers."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.errors import AppError
from app.db.session import get_db
from app.models import SavedSearch, User
from app.schemas.common import Message
from app.schemas.engagement import SavedSearchIn, SavedSearchOut

router = APIRouter(prefix="/saved-searches", tags=["saved-searches"])


def _out(row: SavedSearch) -> SavedSearchOut:
    try:
        filters = json.loads(row.filters_json or "{}")
    except ValueError:
        filters = {}
    return SavedSearchOut(
        id=row.id,
        name=row.name,
        filters=filters,
        result_count=row.result_count,
        created_at=row.created_at,
    )


@router.get("", response_model=list[SavedSearchOut])
def list_saved(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[SavedSearchOut]:
    rows = db.scalars(
        select(SavedSearch)
        .where(SavedSearch.user_id == user.id)
        .order_by(SavedSearch.created_at.desc())
    )
    return [_out(row) for row in rows]


@router.post("", response_model=SavedSearchOut, status_code=201)
def create_saved(
    payload: SavedSearchIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedSearchOut:
    row = SavedSearch(
        user_id=user.id,
        name=payload.name.strip(),
        filters_json=json.dumps(payload.filters, ensure_ascii=False),
        result_count=payload.result_count,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _out(row)


@router.patch("/{search_id}", response_model=SavedSearchOut)
def rename_saved(
    search_id: uuid.UUID,
    payload: SavedSearchIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedSearchOut:
    row = db.scalar(
        select(SavedSearch).where(
            SavedSearch.id == search_id, SavedSearch.user_id == user.id
        )
    )
    if row is None:
        raise AppError(404, "saved_search_not_found", "Gespeicherte Suche nicht gefunden.")
    row.name = payload.name.strip()
    row.filters_json = json.dumps(payload.filters, ensure_ascii=False)
    row.result_count = payload.result_count
    db.commit()
    db.refresh(row)
    return _out(row)


@router.delete("/{search_id}", response_model=Message)
def delete_saved(
    search_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Message:
    row = db.scalar(
        select(SavedSearch).where(
            SavedSearch.id == search_id, SavedSearch.user_id == user.id
        )
    )
    if row is None:
        raise AppError(404, "saved_search_not_found", "Gespeicherte Suche nicht gefunden.")
    db.delete(row)
    db.commit()
    return Message(message="Gespeicherte Suche gelöscht.")
