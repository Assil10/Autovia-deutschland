"""Admin-Übersicht und Händlerportal (Dashboard und Mandantengrenzen)."""

from __future__ import annotations

from sqlalchemy import select

from app.models import Dealer, User, Vehicle


def test_admin_overview(client, admin_headers):
    response = client.get("/api/v1/admin/overview", headers=admin_headers)

    assert response.status_code == 200, response.text
    body = response.json()
    for key in (
        "users_total",
        "customers_total",
        "dealers_total",
        "vehicles_total",
        "vehicles_published",
        "inquiries_total",
        "favorites_total",
        "views_total",
    ):
        assert isinstance(body[key], int)
        assert body[key] >= 0
    assert body["vehicles_total"] >= 500
    assert body["dealers_total"] >= 15
    assert body["inquiries_total"] >= 100
    assert len(body["monthly_listings"]) == 8
    assert len(body["monthly_inquiries"]) == 8
    assert isinstance(body["top_manufacturers"], list)
    assert isinstance(body["top_dealers"], list)


def test_admin_lists_are_filterable(client, admin_headers):
    users = client.get(
        "/api/v1/admin/users",
        params={"role": "customer", "page": 1, "page_size": 5},
        headers=admin_headers,
    )
    assert users.status_code == 200
    body = users.json()
    assert body["total"] > 0
    assert len(body["items"]) == 5
    assert all(item["role"] == "customer" for item in body["items"])

    search = client.get(
        "/api/v1/admin/users",
        params={"q": "customer@autovia.de"},
        headers=admin_headers,
    )
    assert search.status_code == 200
    assert any(item["email"] == "customer@autovia.de" for item in search.json()["items"])

    pending = client.get(
        "/api/v1/admin/dealers", params={"status": "pending"}, headers=admin_headers
    )
    assert pending.status_code == 200
    assert pending.json()
    assert all(item["verification_status"] == "pending" for item in pending.json())

    drafts = client.get(
        "/api/v1/admin/vehicles", params={"status": "draft", "page_size": 5},
        headers=admin_headers,
    )
    assert drafts.status_code == 200
    assert all(item["status"] == "draft" for item in drafts.json()["items"])


def test_dealer_dashboard(client, dealer_headers):
    response = client.get("/api/v1/dealer/dashboard", headers=dealer_headers)

    assert response.status_code == 200, response.text
    body = response.json()
    dealer = body["dealer"]
    assert dealer["name"] == "Autohaus Berlin Premium"
    assert dealer["slug"] == "autohaus-berlin-premium"
    assert dealer["verification_status"] == "approved"

    stats = body["stats"]
    assert stats["total"] > 0
    assert stats["total"] == sum(
        stats[key] for key in ("published", "draft", "reserved", "sold", "archived")
    )
    assert stats["views"] > 0
    assert stats["inquiries_total"] >= stats["inquiries_new"] >= 0
    assert len(body["recent_vehicles"]) <= 5
    assert len(body["recent_inquiries"]) <= 5


def test_dealer_portal_is_scoped_to_own_vehicles(client, dealer_headers, db):
    own = client.get("/api/v1/dealer/vehicles", params={"page_size": 1}, headers=dealer_headers)
    assert own.status_code == 200
    own_items = own.json()["items"]
    assert own_items

    detail = client.get(f"/api/v1/dealer/vehicles/{own_items[0]['id']}", headers=dealer_headers)
    assert detail.status_code == 200

    dealer_user = db.scalar(select(User).where(User.email == "dealer@autovia.de"))
    own_dealer = db.scalar(select(Dealer).where(Dealer.user_id == dealer_user.id))
    assert own_dealer is not None
    other = db.scalar(
        select(Vehicle).where(Vehicle.dealer_id != own_dealer.id).limit(1)
    )
    assert other is not None
    forbidden = client.get(
        f"/api/v1/dealer/vehicles/{other.id}", headers=dealer_headers
    )
    assert forbidden.status_code == 404
    assert forbidden.json()["error"]["code"] == "vehicle_not_found"
