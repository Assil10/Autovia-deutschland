import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/ui/Logo";

const columns = [
  {
    title: "Entdecken",
    links: [
      { label: "Neuwagen", to: "/fahrzeuge?condition=new" },
      { label: "Gebrauchtwagen", to: "/fahrzeuge?condition=used" },
      { label: "Elektro & Hybrid", to: "/fahrzeuge?fuel_type=Elektro,Hybrid" },
      { label: "Händlerverzeichnis", to: "/haendler" },
      { label: "Fahrzeugvergleich", to: "/vergleich" },
    ],
  },
  {
    title: "Service",
    links: [
      { label: "Finanzierung", to: "/finanzierung" },
      { label: "AUTOVIA AI", to: "/ai" },
      { label: "Merkliste", to: "/merkliste" },
      { label: "Mein Konto", to: "/konto" },
      { label: "Häufige Fragen", to: "/faq" },
    ],
  },
  {
    title: "Für Händler",
    links: [
      { label: "Händlerportal", to: "/haendler-portal" },
      { label: "Händler werden", to: "/haendler-registrieren" },
      { label: "Administration", to: "/admin" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-midnight text-silver-500">
      <div className="container py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-silver-500">
              Der deutsche Marktplatz für Neu- und Gebrauchtwagen. Klare Daten,
              geprüfte Händler und eine KI-Beratung, die ausschließlich mit echten
              Inseraten arbeitet.
            </p>
            <div className="mt-6 space-y-2.5 text-sm">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-steel-300" /> Friedrichstraße 120, 10117 Berlin
              </p>
              <a href="tel:+493055501820" className="flex items-center gap-2.5 transition hover:text-white">
                <Phone className="h-4 w-4 text-steel-300" /> +49 30 555 018 20
              </a>
              <a href="mailto:hallo@autovia.example.de" className="flex items-center gap-2.5 transition hover:text-white">
                <Mail className="h-4 w-4 text-steel-300" /> hallo@autovia.example.de
              </a>
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-silver-300">
                  {column.title}
                </h3>
                <ul className="space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link to={link.to} className="transition hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8">
          <div>
            <p className="font-display text-lg font-semibold text-white">Ihr AUTOVIA-Konto wartet.</p>
            <p className="mt-1 text-sm text-silver-500">Merkliste, Suchen und Anfragen – kostenlos in der Demo nutzbar.</p>
          </div>
          <Link
            to="/registrieren"
            className="flex h-11 items-center gap-2 rounded-md bg-steel px-4 text-sm font-medium text-white transition hover:bg-steel-600"
          >
            Kostenlos registrieren <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container flex flex-col gap-4 py-6 text-xs text-silver-600 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AUTOVIA GmbH. Alle Rechte vorbehalten.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/impressum" className="hover:text-silver-300">Impressum</Link>
            <Link to="/datenschutz" className="hover:text-silver-300">Datenschutz</Link>
            <Link to="/agb" className="hover:text-silver-300">AGB</Link>
            <span className="text-silver-600/80">Demo-Projekt · Fahrzeuge und Händler sind synthetische Beispieldaten.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
