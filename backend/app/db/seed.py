"""Reproducible, idempotent seed data for AUTOVIA.

All listings are synthetic demo data. Seeded images are illustrative stock
photography, never photographs of the specific vehicle on offer.
"""

from __future__ import annotations

import json
import random
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.config import BASE_DIR, settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models import (
    CustomerProfile,
    Dealer,
    Favorite,
    Feature,
    Inquiry,
    Manufacturer,
    Model,
    User,
    Vehicle,
    VehicleFeature,
    VehicleImage,
)

SEED = 20240501
rng = random.Random(SEED)
NOW = datetime.now(timezone.utc)
DEMO_PASSWORD = settings.demo_password
FRONTEND_IMAGES = BASE_DIR.parent / "frontend" / "public" / "images"

MANUFACTURERS = [
    {
        "name": "BMW",
        "slug": "bmw",
        "country": "Deutschland",
        "founded": 1916,
        "popular": True,
        "description": "Bayerische Motoren Werke – sportliche Premiumfahrzeuge aus München.",
        "models": [
            ("3er", "3er", "Limousine"),
            ("5er", "5er", "Limousine"),
            ("X3", "x3", "SUV"),
            ("i4", "i4", "Limousine"),
            ("M4", "m4", "Coupé"),
        ],
    },
    {
        "name": "Mercedes-Benz",
        "slug": "mercedes",
        "country": "Deutschland",
        "founded": 1926,
        "popular": True,
        "description": "Mercedes-Benz – Tradition und Innovation in der Oberklasse.",
        "models": [
            ("C-Klasse", "c-klasse", "Limousine"),
            ("E-Klasse", "e-klasse", "Limousine"),
            ("GLC", "glc", "SUV"),
            ("EQE", "eqe", "Limousine"),
            ("A-Klasse", "a-klasse", "Limousine"),
        ],
    },
    {
        "name": "Audi",
        "slug": "audi",
        "country": "Deutschland",
        "founded": 1909,
        "popular": True,
        "description": "Audi – Vorsprung durch Technik, quattro und progressive Designsprache.",
        "models": [
            ("A3", "a3", "Limousine"),
            ("A4", "a4", "Limousine"),
            ("A6", "a6", "Limousine"),
            ("Q5", "q5", "SUV"),
            ("e-tron", "e-tron", "SUV"),
        ],
    },
    {
        "name": "Volkswagen",
        "slug": "volkswagen",
        "country": "Deutschland",
        "founded": 1937,
        "popular": True,
        "description": "Volkswagen – der deutsche Volumenhersteller mit breitester Modellpalette.",
        "models": [
            ("Golf", "golf", "Kleinwagen"),
            ("Passat", "passat", "Kombi"),
            ("Tiguan", "tiguan", "SUV"),
            ("ID.4", "id-4", "SUV"),
            ("Polo", "polo", "Kleinwagen"),
        ],
    },
    {
        "name": "Porsche",
        "slug": "porsche",
        "country": "Deutschland",
        "founded": 1931,
        "popular": True,
        "description": "Porsche – Sportwagenbau aus Zuffenhausen mit ikonischer DNA.",
        "models": [
            ("911", "911", "Sportwagen"),
            ("Cayenne", "cayenne", "SUV"),
            ("Macan", "macan", "SUV"),
            ("Taycan", "taycan", "Sportwagen"),
        ],
    },
    {
        "name": "Opel",
        "slug": "opel",
        "country": "Deutschland",
        "founded": 1862,
        "popular": True,
        "description": "Opel – erschwingliche deutsche Ingenieurskunst aus Rüsselsheim.",
        "models": [
            ("Astra", "astra", "Limousine"),
            ("Corsa", "corsa", "Kleinwagen"),
            ("Insignia", "insignia", "Limousine"),
            ("Mokka", "mokka", "SUV"),
        ],
    },
    {
        "name": "Ford",
        "slug": "ford",
        "country": "USA",
        "founded": 1903,
        "popular": True,
        "description": "Ford – amerikanische Traditionsmarke mit starker Präsenz in Europa.",
        "models": [
            ("Focus", "focus", "Limousine"),
            ("Fiesta", "fiesta", "Kleinwagen"),
            ("Kuga", "kuga", "SUV"),
            ("Mustang", "mustang", "Coupé"),
        ],
    },
    {
        "name": "Toyota",
        "slug": "toyota",
        "country": "Japan",
        "founded": 1937,
        "popular": True,
        "description": "Toyota – japanische Zuverlässigkeit und Pionier der Hybridtechnik.",
        "models": [
            ("Corolla", "corolla", "Limousine"),
            ("RAV4", "rav4", "SUV"),
            ("Yaris", "yaris", "Kleinwagen"),
            ("C-HR", "c-hr", "SUV"),
        ],
    },
    {
        "name": "Hyundai",
        "slug": "hyundai",
        "country": "Südkorea",
        "founded": 1967,
        "popular": True,
        "description": "Hyundai – moderne Mobilität mit starkem Preis-Leistungs-Verhältnis.",
        "models": [
            ("i30", "i30", "Limousine"),
            ("Tucson", "tucson", "SUV"),
            ("Kona", "kona", "SUV"),
            ("Ioniq 5", "ioniq-5", "SUV"),
        ],
    },
    {
        "name": "Kia",
        "slug": "kia",
        "country": "Südkorea",
        "founded": 1944,
        "popular": True,
        "description": "Kia – designorientierte Fahrzeuge mit langer Garantie.",
        "models": [
            ("Ceed", "ceed", "Limousine"),
            ("Sportage", "sportage", "SUV"),
            ("Niro", "niro", "SUV"),
            ("EV6", "ev6", "SUV"),
        ],
    },
    {
        "name": "Renault",
        "slug": "renault",
        "country": "Frankreich",
        "founded": 1899,
        "popular": False,
        "description": "Renault – französische Eleganz und Elektromobilität für alle.",
        "models": [
            ("Clio", "clio", "Kleinwagen"),
            ("Megane", "megane", "Limousine"),
            ("Captur", "captur", "SUV"),
            ("Zoe", "zoe", "Kleinwagen"),
        ],
    },
    {
        "name": "Peugeot",
        "slug": "peugeot",
        "country": "Frankreich",
        "founded": 1810,
        "popular": False,
        "description": "Peugeot – französisches Design mit i-Cockpit und Allure.",
        "models": [
            ("208", "208", "Kleinwagen"),
            ("308", "308", "Limousine"),
            ("3008", "3008", "SUV"),
            ("2008", "2008", "SUV"),
        ],
    },
    {
        "name": "Tesla",
        "slug": "tesla",
        "country": "USA",
        "founded": 2003,
        "popular": True,
        "description": "Tesla – Elektromobilität, Software und Supercharger-Netzwerk.",
        "models": [
            ("Model 3", "model-3", "Limousine"),
            ("Model Y", "model-y", "SUV"),
            ("Model S", "model-s", "Limousine"),
            ("Model X", "model-x", "SUV"),
        ],
    },
    {
        "name": "Volvo",
        "slug": "volvo",
        "country": "Schweden",
        "founded": 1927,
        "popular": True,
        "description": "Volvo – skandinavische Sicherheit und minimalistisches Design.",
        "models": [
            ("XC40", "xc40", "SUV"),
            ("XC60", "xc60", "SUV"),
            ("V60", "v60", "Kombi"),
            ("EX30", "ex30", "SUV"),
        ],
    },
    {
        "name": "Škoda",
        "slug": "skoda",
        "country": "Tschechien",
        "founded": 1895,
        "popular": True,
        "description": "Škoda – tschechische Raumkünstler mit cleveren Details.",
        "models": [
            ("Octavia", "octavia", "Kombi"),
            ("Superb", "superb", "Limousine"),
            ("Kodiaq", "kodiaq", "SUV"),
            ("Enyaq", "enyaq", "SUV"),
        ],
    },
    {
        "name": "MINI",
        "slug": "mini",
        "country": "Großbritannien",
        "founded": 1959,
        "popular": False,
        "description": "MINI – ikonisches Design mit go-kartähnlichem Fahrgefühl.",
        "models": [
            ("Cooper", "cooper", "Kleinwagen"),
            ("Countryman", "countryman", "SUV"),
            ("Clubman", "clubman", "Kombi"),
        ],
    },
    {
        "name": "SEAT",
        "slug": "seat",
        "country": "Spanien",
        "founded": 1950,
        "popular": False,
        "description": "SEAT – mediterranes Design aus Barcelona.",
        "models": [
            ("Leon", "leon", "Limousine"),
            ("Ibiza", "ibiza", "Kleinwagen"),
            ("Ateca", "ateca", "SUV"),
            ("Arona", "arona", "SUV"),
        ],
    },
    {
        "name": "CUPRA",
        "slug": "cupra",
        "country": "Spanien",
        "founded": 2018,
        "popular": False,
        "description": "CUPRA – sportliche Performance-Marke aus Martorell.",
        "models": [
            ("Formentor", "formentor", "SUV"),
            ("Leon", "leon", "Limousine"),
            ("Born", "born", "Kleinwagen"),
            ("Ateca", "ateca", "SUV"),
        ],
    },
    {
        "name": "Mazda",
        "slug": "mazda",
        "country": "Japan",
        "founded": 1920,
        "popular": False,
        "description": "Mazda – Kodo-Design, Skyactiv-Technik und Fahrfreude.",
        "models": [
            ("Mazda3", "mazda3", "Limousine"),
            ("CX-5", "cx-5", "SUV"),
            ("MX-5", "mx-5", "Cabriolet"),
            ("CX-60", "cx-60", "SUV"),
        ],
    },
    {
        "name": "Nissan",
        "slug": "nissan",
        "country": "Japan",
        "founded": 1933,
        "popular": False,
        "description": "Nissan – japanische Innovation und Elektro-Pionier mit dem Leaf.",
        "models": [
            ("Qashqai", "qashqai", "SUV"),
            ("Juke", "juke", "SUV"),
            ("Leaf", "leaf", "Kleinwagen"),
        ],
    },
]

DEALERS = [
    ("Autohaus Berlin Premium", "Berlin", "10115", 52.5320, 13.3840, "Lena Hoffmann", True),
    ("Rheinland Motors", "Köln", "50667", 50.9380, 6.9590, "Markus Weber", True),
    ("Bayerische Automobile", "München", "80331", 48.1370, 11.5750, "Julia Schmid", True),
    ("Hanseatic Cars", "Hamburg", "20095", 53.5510, 10.0010, "Tobias Krüger", True),
    ("Schwaben Auto", "Stuttgart", "70173", 48.7780, 9.1800, "Daniel Fischer", True),
    ("MainTaunus Fahrzeuge", "Frankfurt am Main", "60311", 50.1100, 8.6800, "Sandra Becker", True),
    ("Ruhrgebiet Autocenter", "Essen", "45127", 51.4560, 7.0120, "Michael Schulte", False),
    ("Sachsen Mobility", "Leipzig", "04109", 51.3400, 12.3750, "Anne Richter", False),
    ("Nordlicht Automobile", "Kiel", "24103", 54.3230, 10.1230, "Jan Petersen", False),
    ("Badische Autowelt", "Karlsruhe", "76133", 49.0070, 8.4040, "Petra Wagner", False),
    ("Westfalen Cars", "Münster", "48143", 51.9610, 7.6260, "Stefan Brinkmann", False),
    ("Niedersachsen Autohaus", "Hannover", "30159", 52.3760, 9.7320, "Katrin Wolf", False),
    ("Franken Motors", "Nürnberg", "90402", 49.4520, 11.0770, "Oliver Bauer", False),
    ("Elbe Automobile", "Dresden", "01067", 51.0500, 13.7380, "Miriam Seidel", False),
    ("Bodensee Fahrzeuge", "Freiburg", "79098", 47.9990, 7.8420, "Felix Roth", False),
]

FIRST_NAMES = [
    "Lukas", "Anna", "Felix", "Sophie", "Maximilian", "Lea", "Jonas", "Marie",
    "Paul", "Emma", "Leon", "Mia", "Elias", "Hannah", "Noah", "Lina", "Ben",
    "Clara", "David", "Laura", "Nico", "Sarah", "Tim", "Nina", "Julian",
    "Katharina", "Marco", "Stefanie", "Andreas", "Julia",
]
LAST_NAMES = [
    "Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner",
    "Becker", "Schulz", "Hoffmann", "Koch", "Bauer", "Richter", "Klein",
    "Wolf", "Schröder", "Neumann", "Schwarz", "Zimmermann", "Braun", "Krüger",
    "Hartmann", "Lange", "Werner", "Krause", "Meier", "Lehmann", "Köhler",
    "Walter", "König",
]

FEATURES = {
    "Komfort": [
        "Klimaanlage", "Klimaautomatik", "Sitzheizung", "Lenkradheizung",
        "Sitzbelüftung", "Elektrische Sitze", "Memory-Sitze", "Panoramadach",
        "Standheizung", "Keyless Go", "Elektrische Heckklappe",
    ],
    "Assistenz": [
        "Rückfahrkamera", "360°-Kamera", "Einparkhilfe", "Abstandstempomat",
        "Spurhalteassistent", "Totwinkelassistent", "Notbremsassistent",
        "Verkehrszeichenerkennung", "Müdigkeitswarner", "Nachtsicht",
    ],
    "Infotainment": [
        "Navigation", "Apple CarPlay", "Android Auto", "Bluetooth",
        "DAB+ Radio", "Head-up-Display", "Premium-Soundsystem",
        "Digital Cockpit", "Induktionsladen", "Sprachsteuerung",
    ],
    "Sicherheit": [
        "LED-Scheinwerfer", "Matrix-LED", "Regensensor",
        "Reifendruckkontrolle", "ISOFIX", "Seitenairbags", "Wegfahrsperre",
        "Alarmanlage", "Kurvenlicht",
    ],
    "Außen": [
        "Leichtmetallfelgen", "Anhängerkupplung", "Dachreling", "Sportpaket",
        "Metallic-Lack", "Getönte Scheiben",
    ],
    "Antrieb": [
        "Allradantrieb", "Sportfahrwerk", "Luftfederung", "Adaptive Dämpfer",
    ],
}

INQUIRY_MESSAGES = [
    "Guten Tag, ist das Fahrzeug noch verfügbar? Ich würde gerne eine Probefahrt vereinbaren.",
    "Hallo, können Sie mir mehr Informationen zur Ausstattung und zum Serviceheft geben?",
    "Ich interessiere mich für dieses Fahrzeug. Ist ein Finanzierungsangebot möglich?",
    "Guten Tag, akzeptieren Sie meinen Gebrauchtwagen als Inzahlungnahme?",
    "Bitte senden Sie mir weitere Fotos und Details zum Fahrzeugzustand.",
    "Ist der Preis verhandelbar? Ich könnte das Fahrzeug zeitnah abholen.",
    "Guten Tag, gibt es eine Garantie auf das Fahrzeug? Vielen Dank im Voraus.",
    "Ich möchte gerne einen Termin zur Besichtigung am Wochenende vereinbaren.",
]

VARIANT_TRIMS = [
    "Sport Line", "Business", "Elegance", "Design", "Performance",
    "Comfort", "Advantage", "Luxury", "Urban", "Style",
]


def _slug(value: str) -> str:
    return (
        value.lower()
        .replace("ä", "ae")
        .replace("ö", "oe")
        .replace("ü", "ue")
        .replace("ß", "ss")
        .replace(" ", "-")
    )


def _image_pool() -> list[str]:
    folder = FRONTEND_IMAGES / "cars"
    if not folder.exists():
        return ["/images/cars/car-01.jpg"]
    files = sorted(p for p in folder.glob("car-*.jpg"))
    return [f"/images/cars/{p.name}" for p in files]


def _ensure_dealer_logos() -> None:
    folder = FRONTEND_IMAGES / "dealers"
    folder.mkdir(parents=True, exist_ok=True)
    for index, (name, city, *_rest) in enumerate(DEALERS, start=1):
        initials = "".join(part[0] for part in name.split()[:2]).upper()
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 64">
  <rect width="160" height="64" rx="6" fill="#10151E"/>
  <circle cx="32" cy="32" r="18" fill="none" stroke="#6685AB" stroke-width="2"/>
  <text x="32" y="38" text-anchor="middle" font-family="Arial" font-size="14" font-weight="700" fill="#D5DCE5">{initials}</text>
  <text x="60" y="30" font-family="Arial" font-size="10" font-weight="700" fill="#FFFFFF">{name[:18]}</text>
  <text x="60" y="44" font-family="Arial" font-size="8" fill="#8FA3BC">{city}</text>
</svg>"""
        (folder / f"dealer-{index:02d}.svg").write_text(svg, encoding="utf-8")


def _get_or_create_manufacturer(db: Session, data: dict) -> Manufacturer:
    manufacturer = db.scalar(select(Manufacturer).where(Manufacturer.slug == data["slug"]))
    if manufacturer:
        return manufacturer
    manufacturer = Manufacturer(
        name=data["name"],
        slug=data["slug"],
        country=data["country"],
        logo_url=f"/images/brands/{data['slug']}.svg",
        description=data["description"],
        founded_year=data["founded"],
        is_popular=data["popular"],
    )
    db.add(manufacturer)
    db.flush()
    return manufacturer


def _get_or_create_user(
    db: Session, email: str, full_name: str, role: str = "customer"
) -> User:
    user = db.scalar(select(User).where(User.email == email))
    if user:
        return user
    user = User(
        email=email,
        full_name=full_name,
        password_hash=hash_password(DEMO_PASSWORD),
        role=role,
    )
    db.add(user)
    db.flush()
    if role == "customer":
        user.customer_profile = CustomerProfile(
            phone=f"+49 15{rng.randint(1, 9)} {rng.randint(1000000, 9999999)}",
            city=rng.choice([d[1] for d in DEALERS]),
            postal_code=rng.choice([d[2] for d in DEALERS]),
            newsletter_opt_in=rng.random() < 0.35,
        )
    return user


def seed(db: Session) -> None:
    _ensure_dealer_logos()
    image_pool = _image_pool()

    # -- catalogue ---------------------------------------------------------
    models_by_slug: dict[str, Model] = {}
    manufacturers_by_slug: dict[str, Manufacturer] = {}
    for data in MANUFACTURERS:
        manufacturer = _get_or_create_manufacturer(db, data)
        manufacturers_by_slug[data["slug"]] = manufacturer
        for name, slug, body in data["models"]:
            model = db.scalar(
                select(Model).where(
                    Model.manufacturer_id == manufacturer.id, Model.slug == slug
                )
            )
            if model is None:
                model = Model(
                    manufacturer_id=manufacturer.id,
                    name=name,
                    slug=slug,
                    body_type=body,
                    year_from=rng.randint(2015, 2022),
                )
                db.add(model)
                db.flush()
            models_by_slug[f"{data['slug']}:{slug}"] = model

    # -- features ----------------------------------------------------------
    features: list[Feature] = []
    for category, names in FEATURES.items():
        for name in names:
            slug = _slug(name)
            feature = db.scalar(select(Feature).where(Feature.slug == slug))
            if feature is None:
                feature = Feature(name=name, slug=slug, category=category)
                db.add(feature)
                db.flush()
            features.append(feature)

    # -- dealers -----------------------------------------------------------
    dealers: list[Dealer] = []
    for index, (name, city, postal, lat, lng, owner, featured) in enumerate(DEALERS, start=1):
        slug = _slug(name)
        dealer = db.scalar(select(Dealer).where(Dealer.slug == slug))
        if dealer is None:
            email = "dealer@autovia.de" if index == 1 else f"dealer{index}@autovia.de"
            owner_user = _get_or_create_user(db, email, owner, role="dealer")
            dealer = Dealer(
                user_id=owner_user.id,
                name=name,
                slug=slug,
                logo_url=f"/images/dealers/dealer-{index:02d}.svg",
                description=(
                    f"{name} ist Ihr Fachhändler in {city}. Wir bieten geprüfte "
                    "Neu- und Gebrauchtwagen, faire Finanzierung und persönliche Beratung."
                ),
                street=f"Automobilstraße {rng.randint(1, 120)}",
                postal_code=postal,
                city=city,
                phone=f"+49 {rng.randint(30, 899)} {rng.randint(1000000, 9999999)}",
                email=email,
                website=f"https://www.{slug}.example.de",
                opening_hours=json.dumps(
                    {"Mo-Fr": "09:00-18:30", "Sa": "10:00-14:00", "So": "geschlossen"},
                    ensure_ascii=False,
                ),
                verification_status="approved" if index <= 13 else "pending",
                rating=round(rng.uniform(4.1, 5.0), 2),
                review_count=rng.randint(28, 480),
                is_featured=featured,
                latitude=lat,
                longitude=lng,
            )
            db.add(dealer)
            db.flush()
        dealers.append(dealer)

    # -- customers ---------------------------------------------------------
    demo_customer = _get_or_create_user(db, "customer@autovia.de", "Sophie Neumann")
    customers = [demo_customer]
    for index in range(1, 31):
        first = FIRST_NAMES[index % len(FIRST_NAMES)]
        last = LAST_NAMES[index % len(LAST_NAMES)]
        customers.append(
            _get_or_create_user(
                db, f"kunde{index}@autovia.de", f"{first} {last}", role="customer"
            )
        )

    # -- admin -------------------------------------------------------------
    admin = _get_or_create_user(db, "admin@autovia.de", "AUTOVIA Administration", role="admin")
    admin.role = "admin"

    # -- vehicles ----------------------------------------------------------
    existing = int(db.scalar(select(func.count()).select_from(Vehicle)) or 0)
    target = 500
    catalogue = [
        (manufacturer_slug, data["name"], model_slug, model_name, body, manufacturer)
        for data in MANUFACTURERS
        for (model_name, model_slug, body) in data["models"]
        for manufacturer_slug in [data["slug"]]
        for manufacturer in [manufacturers_by_slug[data["slug"]]]
    ]

    premium = {"porsche": 2.6, "mercedes": 1.7, "bmw": 1.7, "audi": 1.65, "tesla": 1.6, "volvo": 1.45}
    base_by_body = {
        "Kleinwagen": 19000, "Limousine": 33000, "Kombi": 32000, "SUV": 39000,
        "Coupé": 46000, "Cabriolet": 49000, "Van": 36000, "Pick-up": 43000,
        "Sportwagen": 96000,
    }
    fuel_weights = [
        ("Benzin", 0.39), ("Diesel", 0.27), ("Elektro", 0.14),
        ("Hybrid", 0.10), ("Plug-in-Hybrid", 0.07), ("Gas", 0.03),
    ]
    created_vehicles = 0
    for index in range(existing, target):
        brand_slug, brand_name, model_slug, model_name, body, manufacturer = rng.choice(catalogue)
        model = models_by_slug[f"{brand_slug}:{model_slug}"]
        dealer = rng.choice(dealers)

        condition = "new" if rng.random() < 0.38 else "used"
        fuel = rng.choices([f[0] for f in fuel_weights], [f[1] for f in fuel_weights])[0]
        if condition == "new" and fuel in ("Diesel", "Gas"):
            fuel = "Benzin" if rng.random() < 0.6 else "Hybrid"

        if fuel == "Elektro":
            transmission = "Automatik"
        else:
            automatic_probability = 0.72 if brand_slug in premium else 0.5
            transmission = "Automatik" if rng.random() < automatic_probability else "Schaltgetriebe"

        age = 0 if condition == "new" else rng.randint(1, 9)
        year = NOW.year - age
        if condition == "new":
            registration = date(year, rng.randint(1, 10), rng.randint(1, 27))
            mileage = rng.randint(5, 2500)
        else:
            registration = date(year, rng.randint(1, 12), rng.randint(1, 27))
            mileage = rng.randint(8000, 26000) * age + rng.randint(0, 12000)
            mileage = min(mileage, 280000)

        factor = premium.get(brand_slug, 1.0)
        new_price = base_by_body.get(body, 30000) * factor * rng.uniform(0.88, 1.45)
        if condition == "new":
            price = new_price * rng.uniform(0.94, 1.08)
        else:
            depreciation = 0.87 ** age
            mileage_penalty = max(0.68, 1 - (mileage / 500000))
            price = new_price * depreciation * mileage_penalty * rng.uniform(0.92, 1.08)
            price = max(price, 3500)

        if fuel == "Elektro":
            power_ps = rng.choice([170, 204, 218, 231, 286, 340, 408, 476, 530])
            displacement = None
            consumption = round(rng.uniform(15.0, 22.0), 1)  # kWh/100km
            co2 = 0
        else:
            base_power = {"Kleinwagen": 95, "Limousine": 160, "Kombi": 170, "SUV": 190,
                          "Coupé": 260, "Cabriolet": 240, "Van": 150, "Pick-up": 210,
                          "Sportwagen": 380}.get(body, 150)
            power_ps = int(base_power * min(factor, 1.4) * rng.uniform(0.78, 1.28))
            power_ps = max(75, min(power_ps, 650 if body == "Sportwagen" else 400))
            displacement = rng.choice([999, 1197, 1395, 1498, 1598, 1968, 1984, 2995, 2998])
            consumption = round(rng.uniform(4.5, 11.5), 1)
            co2 = int(consumption * rng.uniform(21, 25))

        power_kw = round(power_ps * 0.7355)
        trim = rng.choice(VARIANT_TRIMS)
        engine_label = {
            "Benzin": rng.choice(["1.5 TSI", "2.0 TFSI", "2.0 Turbo", "1.0 EcoBoost"]),
            "Diesel": rng.choice(["1.6 TDI", "2.0 TDI", "2.0 d", "1.5 dCi"]),
            "Elektro": rng.choice(["Long Range", "Performance", "eDrive40", "Pro"]),
            "Hybrid": rng.choice(["1.8 HEV", "2.0 Hybrid", "1.6 Hybrid"]),
            "Plug-in-Hybrid": rng.choice(["1.4 e-Hybrid", "2.0 PHEV", "1.6 PHEV"]),
            "Gas": "1.4 TGI",
        }[fuel]

        days_ago = rng.randint(0, 150)
        created_at = NOW - timedelta(days=days_ago, hours=rng.randint(0, 23))
        status = rng.choices(
            ["published", "reserved", "sold", "draft"],
            [0.86, 0.05, 0.05, 0.04],
        )[0]
        if index < 12:
            status = "published"

        vehicle = Vehicle(
            dealer_id=dealer.id,
            manufacturer_id=manufacturer.id,
            model_id=model.id,
            title=f"{brand_name} {model_name}",
            variant=f"{engine_label} {trim}",
            condition=condition,
            price_cents=int(round(price)) * 100,
            mileage_km=mileage,
            first_registration=registration,
            fuel_type=fuel,
            transmission=transmission,
            body_type=body,
            power_ps=power_ps,
            power_kw=power_kw,
            engine_displacement_cc=displacement,
            fuel_consumption_l=consumption,
            co2_emissions_g=co2,
            doors=3 if body in ("Coupé", "Cabriolet", "Sportwagen") else rng.choice([4, 5]),
            seats=2 if body in ("Coupé", "Sportwagen", "Cabriolet") else 5,
            color=rng.choice(["Schwarz", "Weiß", "Silber", "Grau", "Blau", "Rot", "Grün"]),
            description=(
                f"{brand_name} {model_name} {engine_label} {trim} bei {dealer.name} in {dealer.city}. "
                f"{'Fabrikneues Fahrzeug' if condition == 'new' else 'Geprüfter Gebrauchtwagen'} "
                f"mit {power_ps} PS, {transmission} und umfangreicher Ausstattung. "
                "Alle Angaben sind Demo-Daten. Besichtigung und Probefahrt nach Vereinbarung."
            ),
            location_city=dealer.city,
            location_postal_code=dealer.postal_code,
            latitude=dealer.latitude,
            longitude=dealer.longitude,
            status=status,
            is_featured=rng.random() < 0.09,
            views_count=rng.randint(0, 2400),
            published_at=created_at if status != "draft" else None,
            created_at=created_at,
            updated_at=created_at,
        )
        selected_features = rng.sample(features, rng.randint(9, 17))
        vehicle.feature_links = [VehicleFeature(feature_id=f.id) for f in selected_features]

        for offset in range(3):
            url = image_pool[(index * 3 + offset) % len(image_pool)]
            vehicle.images.append(
                VehicleImage(
                    url=url,
                    alt=f"{brand_name} {model_name} – Symbolbild {offset + 1}",
                    sort_order=offset,
                    is_primary=offset == 0,
                    is_illustrative=True,
                )
            )
        db.add(vehicle)
        created_vehicles += 1
        if created_vehicles % 100 == 0:
            db.commit()

    db.commit()

    # Dealers awaiting approval must not have public listings.
    pending_ids = [d.id for d in dealers if d.verification_status != "approved"]
    if pending_ids:
        db.execute(
            update(Vehicle)
            .where(Vehicle.dealer_id.in_(pending_ids), Vehicle.status != "draft")
            .values(status="draft", is_featured=False)
        )
        db.commit()

    # -- inquiries ---------------------------------------------------------
    inquiry_count = int(db.scalar(select(func.count()).select_from(Inquiry)) or 0)
    vehicles = list(
        db.scalars(
            select(Vehicle).where(Vehicle.status.in_(("published", "reserved"))).limit(300)
        )
    )
    if vehicles and inquiry_count < 100:
        for _ in range(100 - inquiry_count):
            vehicle = rng.choice(vehicles)
            customer = rng.choice(customers) if rng.random() < 0.65 else None
            name = customer.full_name if customer else f"{rng.choice(FIRST_NAMES)} {rng.choice(LAST_NAMES)}"
            email = customer.email if customer else f"{name.lower().replace(' ', '.')}@example.de"
            created_at = NOW - timedelta(days=rng.randint(0, 60), hours=rng.randint(0, 23))
            db.add(
                Inquiry(
                    vehicle_id=vehicle.id,
                    dealer_id=vehicle.dealer_id,
                    user_id=customer.id if customer else None,
                    name=name,
                    email=email,
                    phone=f"+49 15{rng.randint(1, 9)} {rng.randint(1000000, 9999999)}",
                    message=rng.choice(INQUIRY_MESSAGES),
                    status=rng.choices(
                        ["new", "read", "responded", "closed"], [0.3, 0.25, 0.3, 0.15]
                    )[0],
                    created_at=created_at,
                    updated_at=created_at,
                )
            )

    # -- demo favorites ----------------------------------------------------
    if demo_customer and vehicles:
        existing_favorites = int(
            db.scalar(
                select(func.count())
                .select_from(Favorite)
                .where(Favorite.user_id == demo_customer.id)
            )
            or 0
        )
        missing = max(0, 5 - existing_favorites)
        for vehicle in rng.sample(vehicles, min(missing, len(vehicles))):
            db.add(Favorite(user_id=demo_customer.id, vehicle_id=vehicle.id))

    db.commit()


def main() -> None:
    print("AUTOVIA seed: ensuring schema ...")
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
        manufacturers = db.scalar(select(func.count()).select_from(Manufacturer))
        models = db.scalar(select(func.count()).select_from(Model))
        dealers = db.scalar(select(func.count()).select_from(Dealer))
        vehicles = db.scalar(select(func.count()).select_from(Vehicle))
        images = db.scalar(select(func.count()).select_from(VehicleImage))
        features = db.scalar(select(func.count()).select_from(Feature))
        customers = db.scalar(select(func.count()).select_from(User).where(User.role == "customer"))
        inquiries = db.scalar(select(func.count()).select_from(Inquiry))
    print(
        "Seed complete:\n"
        f"  manufacturers: {manufacturers}\n"
        f"  models:        {models}\n"
        f"  dealers:       {dealers}\n"
        f"  vehicles:      {vehicles}\n"
        f"  images:        {images}\n"
        f"  features:      {features}\n"
        f"  customers:     {customers}\n"
        f"  inquiries:     {inquiries}\n"
        "\nDemo accounts (password: %s):\n"
        "  customer@autovia.de\n  dealer@autovia.de\n  admin@autovia.de\n"
        % DEMO_PASSWORD
    )


if __name__ == "__main__":
    main()
