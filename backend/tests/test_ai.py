"""AUTOVIA AI: deterministischer lokaler Fallback ohne OpenAI-Schlüssel."""

from __future__ import annotations


MESSAGE = (
    "Ich suche einen Kombi unter 25000 Euro mit Automatik "
    "und weniger als 100000 Kilometern."
)


def test_ai_local_fallback_response(client, customer_headers, monkeypatch):
    # Der lokale Fallback muss auch dann genutzt werden, wenn ein Key gesetzt ist.
    monkeypatch.setattr("app.services.ai.settings.openai_api_key", "")

    response = client.post(
        "/api/v1/ai/chat", json={"message": MESSAGE}, headers=customer_headers
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["provider"] == "local"
    assert body["conversation_id"]
    assert "AUTOVIA-Datenbank" in body["reply"]
    assert "passende" in body["reply"]
    assert body["vehicles"]

    criteria = body["criteria"]
    assert criteria["body_type"] == "Kombi"
    assert criteria["transmission"] == "Automatik"
    assert criteria["price_max"] == 25000
    assert criteria["mileage_max"] == 100000
    assert body["suggestions"]

    for vehicle in body["vehicles"]:
        assert vehicle["body_type"] == "Kombi"
        assert vehicle["price"] <= 25000
        assert vehicle["mileage_km"] <= 100000


def test_ai_conversation_is_persisted(client, customer_headers, monkeypatch):
    monkeypatch.setattr("app.services.ai.settings.openai_api_key", "")

    first = client.post(
        "/api/v1/ai/chat", json={"message": MESSAGE}, headers=customer_headers
    )
    assert first.status_code == 200
    conversation_id = first.json()["conversation_id"]

    second = client.post(
        "/api/v1/ai/chat",
        json={"message": "Und was gibt es als SUV?", "conversation_id": conversation_id},
        headers=customer_headers,
    )
    assert second.status_code == 200
    assert second.json()["conversation_id"] == conversation_id

    conversations = client.get("/api/v1/ai/conversations", headers=customer_headers)
    assert conversations.status_code == 200
    assert any(item["id"] == conversation_id for item in conversations.json())

    detail = client.get(
        f"/api/v1/ai/conversations/{conversation_id}", headers=customer_headers
    )
    assert detail.status_code == 200
    roles = [message["role"] for message in detail.json()["messages"]]
    assert roles.count("user") == 2
    assert roles.count("assistant") == 2


def test_ai_validation_and_conversations_require_auth(client):
    assert client.get("/api/v1/ai/conversations").status_code == 401

    empty = client.post("/api/v1/ai/chat", json={"message": ""})
    assert empty.status_code == 422
    assert empty.json()["error"]["code"] == "validation_error"
