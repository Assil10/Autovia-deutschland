"""AUTOVIA AI assistant endpoints."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_user, get_optional_user
from app.api.v1.vehicles import favorite_ids_for
from app.core.errors import AppError
from app.db.session import get_db
from app.models import AiConversation, AiMessage, User
from app.schemas.ai import AiChatIn, AiChatOut
from app.services.ai import chat as ai_chat

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/chat", response_model=AiChatOut)
def chat(
    payload: AiChatIn,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> AiChatOut:
    return ai_chat(
        db,
        message=payload.message,
        conversation_id=payload.conversation_id,
        user_id=user.id if user else None,
        favorite_ids=favorite_ids_for(db, user),
    )


@router.get("/conversations")
def list_conversations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[dict]:
    rows = db.scalars(
        select(AiConversation)
        .where(AiConversation.user_id == user.id)
        .order_by(AiConversation.updated_at.desc())
        .limit(20)
    )
    return [
        {
            "id": str(row.id),
            "title": row.title,
            "created_at": row.created_at.isoformat(),
            "updated_at": row.updated_at.isoformat(),
        }
        for row in rows
    ]


@router.get("/conversations/{conversation_id}")
def get_conversation(
    conversation_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    conversation = db.scalar(
        select(AiConversation)
        .where(
            AiConversation.id == conversation_id,
            AiConversation.user_id == user.id,
        )
        .options(selectinload(AiConversation.messages))
    )
    if conversation is None:
        raise AppError(404, "conversation_not_found", "Unterhaltung nicht gefunden.")
    return {
        "id": str(conversation.id),
        "title": conversation.title,
        "messages": [
            {
                "id": str(message.id),
                "role": message.role,
                "content": message.content,
                "payload": json.loads(message.payload_json) if message.payload_json else None,
                "created_at": message.created_at.isoformat(),
            }
            for message in conversation.messages
        ],
    }
