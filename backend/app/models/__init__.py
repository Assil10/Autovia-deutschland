"""SQLAlchemy models.

Importing this package registers every table on ``Base.metadata`` so that
Alembic autogenerate and the seed script see the full schema.
"""

from app.models.ai import AiConversation, AiMessage
from app.models.dealer import Dealer, DealerDocument, Report
from app.models.engagement import (
    Comparison,
    ComparisonVehicle,
    Favorite,
    Inquiry,
    ListingEvent,
    SavedSearch,
    SearchEvent,
)
from app.models.user import CustomerProfile, User
from app.models.vehicle import (
    Feature,
    Manufacturer,
    Model,
    Vehicle,
    VehicleFeature,
    VehicleImage,
)

__all__ = [
    "AiConversation",
    "AiMessage",
    "Comparison",
    "ComparisonVehicle",
    "CustomerProfile",
    "Dealer",
    "DealerDocument",
    "Favorite",
    "Feature",
    "Inquiry",
    "ListingEvent",
    "Manufacturer",
    "Model",
    "Report",
    "SavedSearch",
    "SearchEvent",
    "User",
    "Vehicle",
    "VehicleFeature",
    "VehicleImage",
]
