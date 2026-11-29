"""Merkliste: Hinzufügen, Auflisten und Entfernen von Favoriten."""

from __future__ import annotations

import uuid

from sqlalchemy import select

from app.models import Favorite, User, Vehicle
from app.services.vehicle_query import PUBLIC_STATUSES


def _unfavorited_vehicle_id(db) -> str:
    customer_id = db.scalar(select(User.id).where(User.email == "customer@autovia.de"))
    assert customer_id is not None
    favorites = set(
        db.scalars(select(Favorite.vehicle_id).where(Favorite.user_id == customer_id)).all()
    )
    vehicle = db.scalar(
        select(Vehicle)
        .where(
            Vehicle.status.in_(PUBLIC_STATUSES),
            Vehicle.deleted_at.is_(None),
            Vehicle.id.notin_(favorites) if favorites else True,
        )
        .limit(1)
    )
    assert vehicle is not None
    return str(vehicle.id)


def test_favorites_require_authentication(client, public_vehicle):
    assert client.get("/api/v1/favorites").status_code == 401
    assert (
        client.post(
            "/api/v1/favorites", json={"vehicle_id": public_vehicle["id"]}
        ).status_code
        == 401
    )


def test_add_duplicate_and_remove_favorite(client, customer_headers, db):
    vehicle_id = _unfavorited_vehicle_id(db)
    before = client.get("/api/v1/favorites", headers=customer_headers)
    assert before.status_code == 200
    ids_before = {item["vehicle"]["id"] for item in before.json()}
    assert vehicle_id not in ids_before

    created = client.post(
        "/api/v1/favorites", json={"vehicle_id": vehicle_id}, headers=customer_headers
    )
    removed_from_list = False
    try:
        assert created.status_code == 201, created.text
        body = created.json()
        assert body["vehicle"]["id"] == vehicle_id
        assert body["vehicle"]["is_favorite"] is True

        after = client.get("/api/v1/favorites", headers=customer_headers)
        assert after.status_code == 200
        ids_after = {item["vehicle"]["id"] for item in after.json()}
        assert vehicle_id in ids_after
        assert len(ids_after) == len(ids_before) + 1

        duplicate = client.post(
            "/api/v1/favorites", json={"vehicle_id": vehicle_id}, headers=customer_headers
        )
        assert duplicate.status_code == 409
        error = duplicate.json()["error"]
        assert error["code"] == "already_favorite"
        assert "Merkliste" in error["message"]

        removed = client.delete(
            f"/api/v1/favorites/{vehicle_id}", headers=customer_headers
        )
        assert removed.status_code == 200
        assert "Merkliste entfernt" in removed.json()["message"]
        removed_from_list = True

        final = client.get("/api/v1/favorites", headers=customer_headers)
        assert vehicle_id not in {item["vehicle"]["id"] for item in final.json()}

        again = client.delete(f"/api/v1/favorites/{vehicle_id}", headers=customer_headers)
        assert again.status_code == 404
        assert again.json()["error"]["code"] == "favorite_not_found"
    finally:
        # Aufgeräumt wird in jedem Fall, damit andere Tests unbeeinflusst bleiben.
        if not removed_from_list and created.status_code == 201:
            client.delete(f"/api/v1/favorites/{vehicle_id}", headers=customer_headers)


def test_favorite_unknown_vehicle(client, customer_headers):
    response = client.post(
        "/api/v1/favorites",
        json={"vehicle_id": str(uuid.uuid4())},
        headers=customer_headers,
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "vehicle_not_found"
