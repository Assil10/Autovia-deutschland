"""Domain vocabulary shared by the API, seed data and the AI assistant."""

from __future__ import annotations

FUEL_TYPES = [
    "Benzin",
    "Diesel",
    "Elektro",
    "Hybrid",
    "Plug-in-Hybrid",
    "Gas",
]

TRANSMISSIONS = ["Automatik", "Schaltgetriebe", "Halbautomatik"]

BODY_TYPES = [
    "Limousine",
    "Kombi",
    "SUV",
    "Coupé",
    "Cabriolet",
    "Kleinwagen",
    "Van",
    "Pick-up",
    "Sportwagen",
]

CONDITIONS = ["new", "used"]

VEHICLE_STATUSES = ["draft", "published", "reserved", "sold", "archived"]

INQUIRY_STATUSES = ["new", "read", "responded", "closed"]

DEALER_STATUSES = ["pending", "approved", "rejected"]

ROLES = ["customer", "dealer", "admin"]

SORT_OPTIONS = {
    "relevance": "Empfohlen",
    "newest": "Neueste zuerst",
    "price_asc": "Preis aufsteigend",
    "price_desc": "Preis absteigend",
    "mileage_asc": "Kilometer aufsteigend",
    "year_desc": "Baujahr absteigend",
    "power_desc": "Leistung absteigend",
}

GERMAN_CITIES: list[tuple[str, str, float, float]] = [
    ("Berlin", "10115", 52.5200, 13.4050),
    ("Hamburg", "20095", 53.5511, 9.9937),
    ("München", "80331", 48.1351, 11.5820),
    ("Köln", "50667", 50.9375, 6.9603),
    ("Frankfurt am Main", "60311", 50.1109, 8.6821),
    ("Stuttgart", "70173", 48.7758, 9.1829),
    ("Düsseldorf", "40213", 51.2277, 6.7735),
    ("Leipzig", "04109", 51.3397, 12.3731),
    ("Dresden", "01067", 51.0504, 13.7373),
    ("Hannover", "30159", 52.3759, 9.7320),
    ("Nürnberg", "90402", 49.4521, 11.0767),
    ("Bremen", "28195", 53.0793, 8.8017),
    ("Essen", "45127", 51.4556, 7.0116),
    ("Dortmund", "44135", 51.5136, 7.4653),
    ("Karlsruhe", "76133", 49.0069, 8.4037),
    ("Freiburg", "79098", 47.9990, 7.8421),
    ("Münster", "48143", 51.9607, 7.6261),
    ("Kiel", "24103", 54.3233, 10.1228),
    ("Potsdam", "14467", 52.3906, 13.0645),
    ("Augsburg", "86150", 48.3705, 10.8978),
]
