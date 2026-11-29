"""Fahrzeugvergleiche: maximal drei Fahrzeuge, Persistenz und Löschen."""

from __future__ import annotations

import uuid


def _three_vehicle_ids(client) -> list[str]:
    response = client.get("/api/v1/vehicles", params={"page_size": 3})
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 3
    return [item["id"] for item in items]


def test_compare_three_vehicles_and_cleanup(client, customer_headers):
    ids = _three_vehicle_ids(client)
    created = client.post(
        "/api/v1/comparisons", json={"vehicle_ids": ids}, headers=customer_headers
    )

    assert created.status_code == 201, created.text
    body = created.json()
    assert len(body["vehicles"]) == 3
    assert {item["id"] for item in body["vehicles"]} == set(ids)
    comparison_id = body["id"]
    assert comparison_id

    deleted = False
    try:
        listed = client.get("/api/v1/comparisons", headers=customer_headers)
        assert listed.status_code == 200
        assert any(item["id"] == comparison_id for item in listed.json())

        latest = client.get("/api/v1/comparisons/latest", headers=customer_headers)
        assert latest.status_code == 200
        assert latest.json()["id"] == comparison_id

        response = client.delete(
            f"/api/v1/comparisons/{comparison_id}", headers=customer_headers
        )
        assert response.status_code == 200
        assert "Vergleich gelöscht" in response.json()["message"]
        deleted = True

        listed = client.get("/api/v1/comparisons", headers=customer_headers)
        assert comparison_id not in {item["id"] for item in listed.json()}
    finally:
        if not deleted:
            client.delete(f"/api/v1/comparisons/{comparison_id}", headers=customer_headers)


def test_comparison_rejects_more_than_three(client, customer_headers):
    response = client.post(
        "/api/v1/comparisons",
        json={"vehicle_ids": [str(uuid.uuid4()) for _ in range(4)]},
        headers=customer_headers,
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_comparison_unknown_vehicle(client, customer_headers):
    ids = _three_vehicle_ids(client)[:2] + [str(uuid.uuid4())]
    response = client.post(
        "/api/v1/comparisons", json={"vehicle_ids": ids}, headers=customer_headers
    )

    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "vehicle_not_found"
    assert "Mindestens ein Fahrzeug" in error["message"]


def test_guest_comparison_is_not_persisted(client):
    ids = _three_vehicle_ids(client)[:2]
    response = client.post("/api/v1/comparisons", json={"vehicle_ids": ids})

    assert response.status_code == 201
    assert response.json()["id"] is None
    assert len(response.json()["vehicles"]) == 2
