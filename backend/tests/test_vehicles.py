"""Fahrzeugkatalog: Filtern, Sortieren, Paginieren, Detail und ähnliche Fahrzeuge."""

from __future__ import annotations

import math
import uuid


def test_vehicle_list_pagination(client):
    page1 = client.get("/api/v1/vehicles", params={"page": 1, "page_size": 5})
    page2 = client.get("/api/v1/vehicles", params={"page": 2, "page_size": 5})

    assert page1.status_code == 200
    assert page2.status_code == 200
    first = page1.json()
    second = page2.json()

    assert first["total"] > 10, "Die Demo-Datenbank sollte viele Fahrzeuge enthalten."
    assert first["page"] == 1 and second["page"] == 2
    assert first["page_size"] == 5
    assert first["pages"] == math.ceil(first["total"] / 5)
    assert len(first["items"]) == len(second["items"]) == 5
    assert {item["id"] for item in first["items"]}.isdisjoint(
        {item["id"] for item in second["items"]}
    )

    beyond = client.get("/api/v1/vehicles", params={"page": 100000, "page_size": 5})
    assert beyond.status_code == 200
    assert beyond.json()["items"] == []


def test_vehicle_list_filters(client):
    unfiltered = client.get("/api/v1/vehicles", params={"page_size": 1}).json()["total"]

    bmw = client.get("/api/v1/vehicles", params={"manufacturer": "bmw", "page_size": 10})
    assert bmw.status_code == 200
    bmw_body = bmw.json()
    assert 0 < bmw_body["total"] < unfiltered
    assert all(item["manufacturer"]["slug"] == "bmw" for item in bmw_body["items"])

    affordable = client.get("/api/v1/vehicles", params={"price_max": 20000, "page_size": 10})
    assert affordable.status_code == 200
    assert affordable.json()["items"]
    assert all(item["price"] <= 20000 for item in affordable.json()["items"])

    combined = client.get(
        "/api/v1/vehicles",
        params={
            "manufacturer": "bmw",
            "condition": "used",
            "fuel_type": "Elektro",
            "price_max": 40000,
            "page_size": 10,
        },
    )
    assert combined.status_code == 200
    for item in combined.json()["items"]:
        assert item["manufacturer"]["slug"] == "bmw"
        assert item["condition"] == "used"
        assert item["fuel_type"] == "Elektro"
        assert item["price"] <= 40000

    berlin = client.get("/api/v1/vehicles", params={"city": "Berlin", "page_size": 10})
    assert berlin.status_code == 200
    assert berlin.json()["items"]
    assert all("Berlin" in item["location_city"] for item in berlin.json()["items"])


def test_vehicle_list_sorting(client):
    ascending = client.get("/api/v1/vehicles", params={"sort": "price_asc", "page_size": 10})
    descending = client.get("/api/v1/vehicles", params={"sort": "price_desc", "page_size": 10})
    mileage = client.get("/api/v1/vehicles", params={"sort": "mileage_asc", "page_size": 10})
    power = client.get("/api/v1/vehicles", params={"sort": "power_desc", "page_size": 10})

    assert all(response.status_code == 200 for response in (ascending, descending, mileage, power))

    prices_asc = [item["price"] for item in ascending.json()["items"]]
    prices_desc = [item["price"] for item in descending.json()["items"]]
    mileages = [item["mileage_km"] for item in mileage.json()["items"]]
    powers = [item["power_ps"] for item in power.json()["items"]]

    assert prices_asc == sorted(prices_asc)
    assert prices_desc == sorted(prices_desc, reverse=True)
    assert mileages == sorted(mileages)
    assert powers == sorted(powers, reverse=True)


def test_filter_options(client):
    response = client.get("/api/v1/vehicles/filters")

    assert response.status_code == 200
    body = response.json()
    expected_keys = {
        "manufacturers",
        "fuel_types",
        "transmissions",
        "body_types",
        "cities",
        "price_min",
        "price_max",
        "year_min",
        "year_max",
    }
    assert expected_keys <= set(body)
    assert "bmw" in {m["slug"] for m in body["manufacturers"]}
    assert "Elektro" in body["fuel_types"]
    assert "Automatik" in body["transmissions"]
    assert "SUV" in body["body_types"]
    assert "Berlin" in body["cities"]
    assert 0 <= body["price_min"] < body["price_max"]
    assert 2000 <= body["year_min"] <= body["year_max"] <= 2100


def test_vehicle_detail_and_similar(public_vehicle, client):
    vehicle_id = public_vehicle["id"]
    detail_response = client.get(f"/api/v1/vehicles/{vehicle_id}")

    assert detail_response.status_code == 200
    detail = detail_response.json()
    assert detail["id"] == vehicle_id
    assert detail["title"] == public_vehicle["title"]
    assert detail["dealer"]["name"]
    assert detail["description"]
    assert isinstance(detail["images"], list)
    assert isinstance(detail["features"], list)
    assert detail["status"] in {"published", "reserved"}

    similar_response = client.get(f"/api/v1/vehicles/{vehicle_id}/similar", params={"limit": 3})
    assert similar_response.status_code == 200
    similar = similar_response.json()["items"]
    assert 0 < len(similar) <= 3
    assert all(item["id"] != vehicle_id for item in similar)
    for item in similar:
        assert (
            item["manufacturer"]["id"] == detail["manufacturer"]["id"]
            or item["body_type"] == detail["body_type"]
        )


def test_vehicle_detail_not_found(client):
    response = client.get(f"/api/v1/vehicles/{uuid.uuid4()}")

    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "vehicle_not_found"
    assert "nicht gefunden" in error["message"]


def test_vehicle_list_rejects_unknown_sort(client):
    response = client.get("/api/v1/vehicles", params={"sort": "teuerste_zuerst"})

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
