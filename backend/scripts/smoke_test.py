"""Manual API smoke test (not part of pytest). Run: python scripts/smoke_test.py"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def show(label: str, response):
    print(f"\n=== {label} [{response.status_code}]")
    try:
        data = response.json()
        print(json.dumps(data, ensure_ascii=False, indent=2)[:1200])
    except ValueError:
        print(response.text[:500])
    return response


def main() -> None:
    show("health", client.get("/api/v1/health"))
    show("vehicles", client.get("/api/v1/vehicles", params={"page_size": 2}))
    show("filters", client.get("/api/v1/vehicles/filters"))
    show("manufacturers", client.get("/api/v1/manufacturers"))
    show("dealers", client.get("/api/v1/dealers"))

    login = show(
        "login customer",
        client.post(
            "/api/v1/auth/login",
            json={"email": "customer@autovia.de", "password": "Demo1234!"},
        ),
    )
    token = login.json().get("access_token", "")
    headers = {"Authorization": f"Bearer {token}"}
    show("me", client.get("/api/v1/auth/me", headers=headers))
    show("favorites", client.get("/api/v1/favorites", headers=headers))

    first = client.get("/api/v1/vehicles", params={"page_size": 1}).json()["items"][0]
    show("vehicle detail", client.get(f"/api/v1/vehicles/{first['id']}"))
    show("similar", client.get(f"/api/v1/vehicles/{first['id']}/similar"))

    show(
        "financing",
        client.post(
            "/api/v1/financing/calculate",
            json={"price": 32000, "down_payment": 4000, "annual_rate": 4.9, "months": 48},
        ),
    )

    show(
        "ai fallback",
        client.post(
            "/api/v1/ai/chat",
            json={
                "message": "Ich suche einen zuverlässigen Kombi unter 25.000 Euro, mit Automatik und weniger als 100.000 Kilometern."
            },
        ),
    )

    admin_login = show(
        "login admin",
        client.post(
            "/api/v1/auth/login",
            json={"email": "admin@autovia.de", "password": "Demo1234!"},
        ),
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json().get('access_token', '')}"}
    show("admin overview", client.get("/api/v1/admin/overview", headers=admin_headers))

    dealer_login = show(
        "login dealer",
        client.post(
            "/api/v1/auth/login",
            json={"email": "dealer@autovia.de", "password": "Demo1234!"},
        ),
    )
    dealer_headers = {"Authorization": f"Bearer {dealer_login.json().get('access_token', '')}"}
    show("dealer dashboard", client.get("/api/v1/dealer/dashboard", headers=dealer_headers))


if __name__ == "__main__":
    main()
