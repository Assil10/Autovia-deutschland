# AUTOVIA

AUTOVIA ist ein deutschsprachiger **Demo-Automarktplatz**: Fahrzeugsuche, Händlerprofile, Merkliste, Vergleich, Finanzierungsrechner, Anfragen, Händler- und Adminbereich sowie ein KI-Assistent. Das Repository enthält ein React-Frontend und eine FastAPI-API.

> **Wichtig:** Alle Fahrzeuge, Händler, Preise, Anfragen und Bilder sind synthetische Demo-Daten. Die Bilder sind illustrative Stockfotos und zeigen nicht das jeweilige angebotene Fahrzeug. Finanzierungs- und KI-Ausgaben sind unverbindlich.

## Screenshots

| | |
| --- | --- |
| ![AUTOVIA Startseite](docs/screenshots/01-startseite.png) | ![Marktplatz mit Filtern](docs/screenshots/02-marktplatz.png) |
| *Startseite mit Marken-Highlights* | *Fahrzeugsuche mit URL-synchronisierten Filtern* |
| ![Fahrzeugdetail](docs/screenshots/03-fahrzeugdetail.png) | ![Händlerübersicht](docs/screenshots/04-haendler.png) |
| *Inserat mit Galerie, Ausstattung und Finanzierung* | *Händlerverzeichnis mit Profilen* |
| ![Finanzierungsrechner](docs/screenshots/05-finanzierung.png) | ![Anmeldung](docs/screenshots/06-anmeldung.png) |
| *Monatliche Rate und Tilgungsplan* | *Anmeldung vor roter Fahrzeugkulisse* |
| ![KI-Assistent](docs/screenshots/07-ki-assistent.png) | ![Konto-Übersicht](docs/screenshots/08-konto.png) |
| *Datenbankgestützte Fahrzeugempfehlungen* | *Konto-Übersicht mit Kennzahlen, Favoriten und Anfragen* |
| ![Merkliste](docs/screenshots/09-merkliste.png) | |
| *Merkliste mit Filtern, Vergleich, Notizen und Anfragen* | |

Die Bilder wurden mit `npm run screenshots` aus der laufenden Demo erzeugt (Voraussetzung: Backend auf `:8000` und Frontend auf `:5174`).

## Architektur

| Bereich | Technik | Ort |
| --- | --- | --- |
| Frontend | React 18, TypeScript, Vite 5, Tailwind CSS, React Query, Axios, React Router | `frontend/` |
| Backend | FastAPI, Pydantic, SQLAlchemy 2, Alembic, JWT (PyJWT), bcrypt | `backend/` |
| Datenbank | lokal SQLite, per Docker Compose / Deployment PostgreSQL 16 | `DATABASE_URL` |
| Uploads | lokales Verzeichnis, statisch unter `/uploads` ausgeliefert | `UPLOAD_DIR` |
| KI | deterministischer Lokal-Modus, optional OpenAI-kompatibler Provider | `OPENAI_*` |
| Auth | Bearer-Token im `localStorage` (`autovia_token`) | `/api/v1/auth/*` |

Die API liegt unter dem Präfix `/api/v1`. Das Frontend nutzt im Dev-Modus den Vite-Proxy (`/api`, `/uploads` → `http://127.0.0.1:8000`); für Container und Produktion wird `VITE_API_URL` gesetzt.

## Schnellstart lokal (SQLite, ohne Docker)

Voraussetzungen: Python 3.11+ (empfohlen 3.12) und Node.js 20+ mit npm.

### Alles mit einem Befehl starten

```bash
npm run dev
```

Der Befehl im Projektstamm startet Backend und Frontend gemeinsam. Er legt fehlende `.env`-Dateien an, erzeugt bei Bedarf `backend/.venv`, installiert fehlende Python- und npm-Abhängigkeiten und erzeugt die Demo-Datenbank, falls sie noch nicht existiert. `Strg+C` beendet beide Dienste.

| Zweck | URL |
| --- | --- |
| Frontend (Vite) | <http://localhost:5174> |
| API-Basis | <http://localhost:8000/api/v1> |
| Swagger UI | <http://localhost:8000/docs> |
| ReDoc | <http://localhost:8000/redoc> |
| OpenAPI-Schema | <http://localhost:8000/openapi.json> |
| Healthcheck | <http://localhost:8000/health> oder <http://localhost:8000/api/v1/health> |

Die Ports lassen sich bei Bedarf überschreiben (PowerShell: `$env:FRONTEND_PORT="5175"; npm run dev`, Bash: `FRONTEND_PORT=5175 npm run dev`; entsprechend für `BACKEND_PORT`).

### Manuell starten (optional)

```bash
# Backend
cd backend
python -m venv .venv
# Windows (PowerShell): .venv\Scripts\Activate.ps1
# macOS/Linux:          source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
python seed.py
uvicorn app.main:app --reload --port 8000
```

```bash
# Frontend (zweites Terminal)
cd frontend
npm ci
cp .env.example .env
npm run dev
```

### Demo-Konten

Nach `python seed.py` (bzw. `docker compose exec backend python seed.py`):

| Rolle | E-Mail | Passwort |
| --- | --- | --- |
| Kunde | `customer@autovia.de` | `Demo1234!` |
| Händler | `dealer@autovia.de` | `Demo1234!` |
| Admin | `admin@autovia.de` | `Demo1234!` |

Das Passwort entspricht `DEMO_PASSWORD` (Standard `Demo1234!`). Weitere Demo-Händler heißen `dealer2@autovia.de` … `dealer15@autovia.de`.

## Docker Compose (PostgreSQL 16)

Die `.env.example` im Projektstamm ist die Vorlage für Compose und die Deployment-Beispiele. Das Backend liest beim direkten Start ohne Docker zusätzlich `backend/.env`.

```bash
cp .env.example .env
# Vor Produktiveinsatz SECRET_KEY und POSTGRES_PASSWORD ersetzen!
docker compose up --build
```

- Frontend: <http://localhost:8080> (nginx, statisches Build)
- Backend/API: <http://localhost:8000> (Swagger unter `/docs`)
- PostgreSQL ist nur im Compose-Netzwerk erreichbar (`db:5432`); kein Host-Port, um Konflikte zu vermeiden.
- `AUTO_CREATE_DB=true` erzeugt beim Start die Tabellen, **aber keine Demo-Daten**. Danach optional:

```bash
docker compose exec backend python seed.py
docker compose exec backend alembic upgrade head   # bei AUTO_CREATE_DB=false
docker compose logs -f backend
docker compose down          # stoppt Container, behält Volumes
docker compose down -v       # ACHTUNG: löscht DB- und Upload-Volumes
```

Die Compose-Datei und die Dockerfiles sind als Vorlage erstellt und in dieser Ausgabe **nicht zur Laufzeit verifiziert**. Prüfen Sie Ihre Umgebung bei Bedarf mit `docker compose config`.

## Skripte

| Befehl | Ort | Zweck |
| --- | --- | --- |
| `npm run dev` | Projektstamm | Backend + Frontend gemeinsam starten |
| `python -m pip install -r requirements.txt` | `backend/` | Backend-Abhängigkeiten installieren |
| `python seed.py` | `backend/` | Demo-Daten neu/anlegen (idempotent) |
| `uvicorn app.main:app --reload --port 8000` | `backend/` | API im Entwicklungsmodus |
| `python scripts/smoke_test.py` | `backend/` | Manueller API-Smoke-Test (kein pytest) |
| `python -m pytest -q` | `backend/` | Backend-Tests; CI toleriert nur Exit 5 (keine Tests), keine Fehlschläge |
| `alembic upgrade head` | `backend/` | Migrationen anwenden |
| `npm ci` | `frontend/` | Frontend-Abhängigkeiten aus Lockfile |
| `npm run dev` | `frontend/` | Vite-Dev-Server auf Port 5174 |
| `npx tsc -b` | `frontend/` | Typecheck |
| `npm run build` | `frontend/` | Typecheck + Produktions-Build nach `dist/` |
| `npm run test:run` | `frontend/` | Vitest einmalig (CI nutzt `--passWithNoTests`) |
| `npm test` | `frontend/` | Vitest im Watch-Modus |
| `npm run e2e` | `frontend/` | Playwright (z. B. `npx playwright install chromium`) |
| `npm run screenshots` | `frontend/` | Erzeugt die Screenshots in `docs/screenshots/` |

## Umgebungsvariablen

Die Root-`.env.example` enthält alle Variablen. Wichtige Werte:

| Variable | Standard | Bedeutung |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | Wird im API-Startup geloggt |
| `SECRET_KEY` | Platzhalter | JWT-Signatur; in Produktion zufällig generieren |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `10080` | Gültigkeit der Zugriffstokens |
| `DATABASE_URL` | `sqlite:///./autovia.db` | SQLAlchemy-URL; Compose überschreibt auf Postgres |
| `CORS_ORIGINS` | `localhost:5174`, `127.0.0.1:5174`, `localhost:5173`, `127.0.0.1:5173`, `localhost:8080`, `127.0.0.1:8080` | Erlaubte Browser-Origins (komma-getrennt) |
| `UPLOAD_DIR` | `./uploads` | Lokales Upload-Verzeichnis; Compose: `/var/data/uploads` |
| `MAX_UPLOAD_MB` | `8` | Serverseitiges Upload-Limit |
| `OPENAI_API_KEY` | leer | Optional; leer = lokaler deterministischer Assistent |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | OpenAI-kompatible Basis-URL |
| `OPENAI_MODEL` | `gpt-4o-mini` | Modellname |
| `AUTO_CREATE_DB` | `true` | Tabellen beim Start anlegen; Produktion: `false` + Alembic |
| `DEMO_PASSWORD` | `Demo1234!` | Passwort der Seed-Konten |
| `VITE_API_URL` | `/api/v1` | Frontend-API-Basis; im Vite-Dev leer lassen |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `autovia` / Platzhalter / `autovia` | Nur für Docker Compose |

Umgebungsvariablen aus der Shell bzw. aus `docker compose environment:` haben Vorrang vor einer `.env`-Datei (`python-dotenv` überschreibt nicht).

## Sicherheit & Demo-Daten

- `.env`-Dateien und echte Secrets **nie** committen. `SECRET_KEY` z. B. mit `python -c "import secrets; print(secrets.token_urlsafe(48))"` erzeugen.
- `DEMO_PASSWORD` und die Demo-Konten sind ausschließlich für lokale Demos gedacht. Nicht auf produktiven Datenbanken seeden.
- `CORS_ORIGINS` in Produktion auf konkrete Frontend-Domains einschränken.
- Das In-Process-Rate-Limiting ist pro Instanz und nicht für mehrere Workers/Instanzen gedacht.
- Uploads liegen lokal und werden unter `/uploads` **ohne Auth** ausgeliefert. Für Produktion einen persistenten Datenträger oder Object Storage vorsehen und keine vertraulichen Daten hochladen.
- `OPENAI_API_KEY` wird nur im Backend gelesen und niemals an den Browser ausgeliefert.
- Seed-Daten enthalten keine echten personenbezogenen Daten; Händler-Websites nutzen `.example.de`.

Weitere deployed Schritte: [`docs/deployment.md`](docs/deployment.md) (Vercel + Render).
