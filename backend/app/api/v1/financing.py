"""Financing calculator endpoint."""

from __future__ import annotations

from fastapi import APIRouter

from app.schemas.engagement import FinancingIn, FinancingOut
from app.services.financing import calculate_financing

router = APIRouter(prefix="/financing", tags=["financing"])


@router.post("/calculate", response_model=FinancingOut)
def calculate(payload: FinancingIn) -> FinancingOut:
    return calculate_financing(payload)
