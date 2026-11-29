# Deployment: Vercel (Frontend) + Render (Backend/Postgres)

Diese Anleitung beschreibt eine kostenlose bzw. kleine Demo-Installation mit Vercel für das statische Frontend und Render für API und PostgreSQL. Sie ist eine Vorlage; die hier erstellten Docker-/Deploy-Dateien wurden in diesem Scaffolding **nicht zur Laufzeit verifiziert**. Prüfen Sie die Werte vor dem Go-Live in der jeweiligen Plattform.

## Übersicht

```
Browser ── https://<frontend>.vercel.app ──> Vercel (Vite-Build, statisch)
                                               │ VITE_API_URL
                                               ▼
                                  https://<backend>.onrender.com/api/v1
                                               │
                                               ▼
                                     Render PostgreSQL 16
```

Wichtig: Auf Vercel gibt es keinen nginx-Proxy. `VITE_API_URL` muss daher die **vollständige** Backend-URL plus `/api/v1` enthalten und wird beim Build in das Frontend eingebettet.

---

## 1. Render: PostgreSQL anlegen

1. Im Render-Dashboard: **New → PostgreSQL**.
2. Name z. B. `autovia-db`, Region möglichst nah am Web Service, PostgreSQL-Version 16 wählen.
3. Nach dem Ready-Status die **Internal Database Connection String** kopieren.
4. Für SQLAlchemy das Schema auf `postgresql+psycopg://` umstellen:

```text
postgres://user:pass@host/db
→ postgresql+psycopg://user:pass@host/db
```

Die interne URL (`... @db-...:5432/...`) innerhalb desselben Render-Regionsnetzes verwenden, nicht die externe, wenn nicht nötig.

---

## 2. Render: Backend-Web-Service anlegen

### Variante A – Docker (nutzt `backend/Dockerfile`)

**New → Web Service → Existing Image / Repository** und:

| Einstellung | Wert |
| --- | --- |
| Dockerfile Path | `backend/Dockerfile` |
| Docker Build Context | `backend` (falls im Dashboard konfigurierbar) |
| Health Check Path | `/health` |
| Instanz-Typ/Region | wie gewünscht, gleiche Region wie DB |

Falls Render in Ihrem Setup keinen separaten Build-Kontext anbietet, Variante B nutzen.

### Variante B – Native Python

| Einstellung | Wert |
| --- | --- |
| Runtime | Python 3.12 |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| Health Check Path | `/health` |

### Backend-Umgebungsvariablen (Render → Environment)

| Variable | Beispiel / Hinweis |
| --- | --- |
| `ENVIRONMENT` | `production` |
| `SECRET_KEY` | langer Zufallswert, z. B. `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` |
| `DATABASE_URL` | `postgresql+psycopg://<user>:<pass>@<host>:5432/<db>` aus Schritt 1 |
| `CORS_ORIGINS` | `https://<frontend>.vercel.app` (zusätzlich Preview-URLs und `http://localhost:5173`, falls lokal gegen Prod-API entwickelt wird) |
| `UPLOAD_DIR` | `/var/data/uploads` (mit Render Disk gemountet) |
| `MAX_UPLOAD_MB` | `8` |
| `AUTO_CREATE_DB` | `false` (Schema über Alembic) |
| `OPENAI_API_KEY` | optional, leer = lokaler KI-Fallback |
| `OPENAI_BASE_URL` | optional, `https://api.openai.com/v1` |
| `OPENAI_MODEL` | optional, `gpt-4o-mini` |
| `DEMO_PASSWORD` | nur für Staging; in Produktion nicht setzen oder seeden |

Nach dem ersten Deploy das Schema anlegen. Je nach Service-Typ entweder als Pre-Deploy Command (wenn verfügbar) oder über **Shell**:

```bash
cd /app            # Docker-Container; bei Native Python im Verzeichnis `backend/` bleiben
alembic upgrade head
```

Optional **nur für Staging/Demo** synthetische Daten erzeugen:

```bash
cd /app
python seed.py
```

`seed.py` ist idempotent, legt aber Demo-Konten mit `DEMO_PASSWORD` an (`customer@autovia.de`, `dealer@autovia.de`, `admin@autovia.de`). Nicht auf einer produktiven Datenbank ausführen.

### Uploads

Die API liefert Uploads statisch unter `/uploads` aus. Ohne persistente Disk gehen Dateien bei jedem Redeploy verloren:

- Render **Disk** am Mount-Pfad `/var/data` hinzufügen und `UPLOAD_DIR=/var/data/uploads` setzen.
- Für echten Produktionsbetrieb langfristig Object Storage vorsehen (erfordert eine kleine Code-Änderung an `app.main`/Upload-Service).
- `client_max_body_size` im lokalen nginx ist bereits großzügig gesetzt; Render selbst hat keine nginx-Schicht, hier gilt `MAX_UPLOAD_MB`.

Backend-URL nach dem Deploy notieren: `https://<backend>.onrender.com`.

---

## 3. Vercel: Frontend deployen

1. **Add New → Project** und das Repository importieren.
2. Einstellungen:
   | Einstellung | Wert |
   | --- | --- |
   | Framework Preset | Vite |
   | Root Directory | `frontend` |
   | Install Command | `npm ci` |
   | Build Command | `npm run build` |
   | Output Directory | `dist` |
3. Environment Variable (Production **und** Preview, falls Vorschauen die API nutzen sollen):

```text
VITE_API_URL=https://<backend>.onrender.com/api/v1
```

`VITE_*`-Variablen werden beim Build eingebettet → nach Änderung redeployen.

4. SPA-Fallback für React Router. Falls noch keine `vercel.json` im `frontend/`-Root liegt, folgenden Inhalt als `frontend/vercel.json` anlegen:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

Danach sind direkte Aufrufe wie `/fahrzeuge` oder `/anmelden` möglich. Statische Assets werden von Vercel weiterhin ausgeliefert.

5. CORS im Backend um die Vercel-Domain ergänzen, sonst blockiert der Browser die Requests. Für lokale Entwicklung gegen die Produktions-API `http://localhost:5173` temporär mit aufnehmen.

---

## 4. Lokale Vorprüfung

```bash
# Backend
cd backend
python -m pip install -r requirements.txt
python -m pytest -q          # Exit 5 = aktuell keine Tests vorhanden
python scripts/smoke_test.py # gegen lokalen uvicorn auf :8000

# Frontend
cd frontend
npm ci
npx tsc -b
npm run build
npm run test:run -- --passWithNoTests

# Container-Konfiguration (Docker verfügbar vorausgesetzt)
cd ..
docker compose config
```

---

## 5. Häufige Probleme

| Symptom | Prüfung |
| --- | --- |
| 502/Timeout vom Backend | Render-Logs, `PORT`, Start Command, Health Check `/health` |
| CORS-Fehler im Browser | `CORS_ORIGINS` exakt auf die Vercel-Domain setzen (kein trailing slash), redeployen |
| 404 bei direkter Frontend-URL | `frontend/vercel.json` mit SPA-Rewrite vorhanden? |
| Tabellen fehlen | `alembic upgrade head` im Backend ausführen; `AUTO_CREATE_DB=false` ist korrekt |
| Token nach Redeploy ungültig | `SECRET_KEY` stabil halten, nicht bei jedem Deploy neu generieren |
| Uploads verschwinden | Render Disk/`UPLOAD_DIR` prüfen oder Object Storage nutzen |
| KI antwortet „lokal“ | `OPENAI_API_KEY` leer; das ist der gewollte Fallback |
| Demo-Login funktioniert nicht | `python seed.py` ausgeführt und `DEMO_PASSWORD` beachtet? |
