"""Finanzierungsrechner: Annuität, Tilgungsplan und Eingabevalidierung."""

from __future__ import annotations

import pytest


def test_financing_calculation(client):
    response = client.post(
        "/api/v1/financing/calculate",
        json={
            "price": 32000,
            "down_payment": 4000,
            "annual_rate": 4.9,
            "months": 48,
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["price"] == 32000
    assert body["down_payment"] == 4000
    assert body["loan_amount"] == 28000
    assert 600 < body["monthly_installment"] < 700
    assert body["total_repayment"] > body["loan_amount"]
    assert body["total_interest"] > 0
    assert len(body["schedule"]) == 48

    schedule = body["schedule"]
    assert schedule[0]["month"] == 1
    assert schedule[-1]["month"] == 48
    assert schedule[-1]["balance"] == 0
    assert sum(row["interest"] for row in schedule) == pytest.approx(
        body["total_interest"], abs=0.05
    )
    assert "kein verbindliches Finanzierungsangebot" in body["disclaimer"]


def test_financing_without_interest(client):
    response = client.post(
        "/api/v1/financing/calculate",
        json={"price": 12000, "down_payment": 2000, "annual_rate": 0, "months": 12},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["monthly_installment"] == pytest.approx(10000 / 12, abs=0.01)
    assert body["total_interest"] == 0
    assert body["total_repayment"] == 10000
    assert len(body["schedule"]) == 12
    assert all(row["interest"] == 0 for row in body["schedule"])


def test_financing_validation_errors(client):
    too_large_down_payment = client.post(
        "/api/v1/financing/calculate",
        json={"price": 20000, "down_payment": 20000, "months": 48},
    )
    assert too_large_down_payment.status_code == 422
    error = too_large_down_payment.json()["error"]
    assert error["code"] == "validation_error"
    assert "Anzahlung" in error["fields"]["down_payment"]

    too_short_term = client.post(
        "/api/v1/financing/calculate", json={"price": 20000, "months": 3}
    )
    assert too_short_term.status_code == 422
    assert "months" in too_short_term.json()["error"]["fields"]

    too_cheap = client.post("/api/v1/financing/calculate", json={"price": 500})
    assert too_cheap.status_code == 422
    assert "price" in too_cheap.json()["error"]["fields"]
