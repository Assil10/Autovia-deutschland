"""Login, /auth/me und rollenbasierte Zugriffskontrolle (RBAC)."""

from __future__ import annotations

from conftest import DEMO_EMAILS, DEMO_PASSWORD


def test_demo_logins_return_roles(client):
    for role, email in DEMO_EMAILS.items():
        response = client.post(
            "/api/v1/auth/login", json={"email": email, "password": DEMO_PASSWORD}
        )
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["access_token"]
        assert body["token_type"] == "bearer"
        assert body["user"]["email"] == email
        assert body["user"]["role"] == role
        assert body["user"]["is_active"] is True


def test_login_with_wrong_password(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": DEMO_EMAILS["customer"], "password": "FalschesPasswort123"},
    )

    assert response.status_code == 401
    error = response.json()["error"]
    assert error["code"] == "invalid_credentials"
    assert "falsch" in error["message"].lower()


def test_me_requires_authentication(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401
    error = response.json()["error"]
    assert error["code"] == "not_authenticated"
    assert "melden" in error["message"]


def test_me_with_invalid_token(client):
    response = client.get(
        "/api/v1/auth/me", headers={"Authorization": "Bearer kein-gueltiges-token"}
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "not_authenticated"


def test_me_returns_customer_profile(client, customer_headers):
    response = client.get("/api/v1/auth/me", headers=customer_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == DEMO_EMAILS["customer"]
    assert body["role"] == "customer"
    assert body["profile"] is not None
    assert "city" in body["profile"]


def test_me_returns_dealer_information(client, dealer_headers):
    response = client.get("/api/v1/auth/me", headers=dealer_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["role"] == "dealer"
    assert body["dealer_slug"] == "autohaus-berlin-premium"
    assert body["dealer_status"] == "approved"


def test_customer_is_forbidden_from_admin_area(client, customer_headers):
    response = client.get("/api/v1/admin/overview", headers=customer_headers)

    assert response.status_code == 403
    error = response.json()["error"]
    assert error["code"] == "forbidden"
    assert "Berechtigung" in error["message"]


def test_customer_is_forbidden_from_dealer_portal(client, customer_headers):
    response = client.get("/api/v1/dealer/dashboard", headers=customer_headers)

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_dealer_is_forbidden_from_admin_area(client, dealer_headers):
    response = client.get("/api/v1/admin/overview", headers=dealer_headers)

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden"


def test_dealer_portal_dashboard_is_allowed(client, dealer_headers):
    response = client.get("/api/v1/dealer/dashboard", headers=dealer_headers)

    assert response.status_code == 200
    assert response.json()["dealer"]["name"] == "Autohaus Berlin Premium"
