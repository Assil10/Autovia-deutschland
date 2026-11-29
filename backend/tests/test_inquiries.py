"""Kundenanfragen: Anlegen und Validierung der Formulareingaben."""

from __future__ import annotations

import uuid

VALID_INQUIRY = {
    "name": "Max Mustermann",
    "email": "max.mustermann@example.de",
    "phone": "+49 170 1234567",
    "message": "Guten Tag, ist das Fahrzeug noch verfügbar? Ich möchte eine Probefahrt vereinbaren.",
    "privacy_accepted": True,
}


def test_create_inquiry_and_see_it_in_my_list(client, customer_headers, public_vehicle):
    response = client.post(
        "/api/v1/inquiries",
        params={"vehicle_id": public_vehicle["id"]},
        json=VALID_INQUIRY,
        headers=customer_headers,
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["name"] == VALID_INQUIRY["name"]
    assert body["email"] == VALID_INQUIRY["email"]
    assert body["status"] == "new"
    assert body["vehicle"]["id"] == public_vehicle["id"]
    assert body["dealer_name"]

    listed = client.get("/api/v1/inquiries", headers=customer_headers)
    assert listed.status_code == 200
    assert any(item["id"] == body["id"] for item in listed.json())


def test_inquiry_can_be_sent_as_guest(client, public_vehicle):
    response = client.post(
        "/api/v1/inquiries",
        params={"vehicle_id": public_vehicle["id"]},
        json=VALID_INQUIRY,
    )

    assert response.status_code == 201
    assert response.json()["status"] == "new"


def test_inquiry_validation_errors(client, public_vehicle):
    endpoint = "/api/v1/inquiries"
    params = {"vehicle_id": public_vehicle["id"]}

    no_privacy = client.post(
        endpoint,
        params=params,
        json={**VALID_INQUIRY, "privacy_accepted": False},
    )
    assert no_privacy.status_code == 422
    error = no_privacy.json()["error"]
    assert error["code"] == "validation_error"
    assert "Bitte überprüfen" in error["message"]
    assert "privacy_accepted" in error["fields"]
    assert "Datenverarbeitung" in error["fields"]["privacy_accepted"]

    short_message = client.post(
        endpoint, params=params, json={**VALID_INQUIRY, "message": "Hallo"}
    )
    assert short_message.status_code == 422
    assert "message" in short_message.json()["error"]["fields"]

    bad_email = client.post(
        endpoint, params=params, json={**VALID_INQUIRY, "email": "keine-email"}
    )
    assert bad_email.status_code == 422
    assert "email" in bad_email.json()["error"]["fields"]


def test_inquiry_unknown_vehicle(client):
    response = client.post(
        "/api/v1/inquiries",
        params={"vehicle_id": str(uuid.uuid4())},
        json=VALID_INQUIRY,
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "vehicle_not_found"
