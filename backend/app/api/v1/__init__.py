"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    ai,
    auth,
    comparisons,
    dealer_portal,
    dealers,
    favorites,
    financing,
    inquiries,
    manufacturers,
    saved_searches,
    users,
    vehicles,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(vehicles.router)
api_router.include_router(manufacturers.router)
api_router.include_router(dealers.router)
api_router.include_router(favorites.router)
api_router.include_router(saved_searches.router)
api_router.include_router(inquiries.router)
api_router.include_router(comparisons.router)
api_router.include_router(financing.router)
api_router.include_router(ai.router)
api_router.include_router(dealer_portal.router)
api_router.include_router(admin.router)
