"""Gespeicherte Suchen: Anlegen, Auflisten, Umbenennen und Löschen."""

from __future__ import annotations

import uuid


def test_saved_searches_require_authentication(client):
    assert client.get("/api/v1/saved-searches").status_code == 401
    assert (
        client.post(
            "/api/v1/saved-searches",
            json={"name": "Meine Suche", "filters": {}, "result_count": 0},
        ).status_code
        == 401
    )


def test_saved_search_create_list_delete(client, customer_headers):
    payload = {
        "name": "Kombis unter 25.000 €",
        "filters": {"body_type": "Kombi", "price_max": 25000},
        "result_count": 42,
    }
    created = client.post("/api/v1/saved-searches", json=payload, headers=customer_headers)

    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == payload["name"]
    assert body["filters"] == payload["filters"]
    assert body["result_count"] == 42
    search_id = body["id"]
    deleted = False

    try:
        listed = client.get("/api/v1/saved-searches", headers=customer_headers)
        assert listed.status_code == 200
        assert any(item["id"] == search_id for item in listed.json())

        renamed = client.patch(
            f"/api/v1/saved-searches/{search_id}",
            json={"name": "Günstige Kombis", "filters": {}, "result_count": 7},
            headers=customer_headers,
        )
        assert renamed.status_code == 200
        assert renamed.json()["name"] == "Günstige Kombis"
        assert renamed.json()["result_count"] == 7

        response = client.delete(
            f"/api/v1/saved-searches/{search_id}", headers=customer_headers
        )
        assert response.status_code == 200
        assert "gelöscht" in response.json()["message"]
        deleted = True

        listed = client.get("/api/v1/saved-searches", headers=customer_headers)
        assert search_id not in {item["id"] for item in listed.json()}

        missing = client.delete(
            f"/api/v1/saved-searches/{uuid.uuid4()}", headers=customer_headers
        )
        assert missing.status_code == 404
        assert missing.json()["error"]["code"] == "saved_search_not_found"
    finally:
        if not deleted:
            client.delete(f"/api/v1/saved-searches/{search_id}", headers=customer_headers)


def test_saved_search_validation_error(client, customer_headers):
    response = client.post(
        "/api/v1/saved-searches", json={"name": "x"}, headers=customer_headers
    )

    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert "Bitte überprüfen" in error["message"]
    assert "name" in error["fields"]
