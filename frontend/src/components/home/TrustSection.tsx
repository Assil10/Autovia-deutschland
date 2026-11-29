import { BadgeCheck, Calculator, Database, Headphones } from "lucide-react";

const items = [
  {
    icon: BadgeCheck,
    title: "Geprüfte Händler",
    text: "Jeder Händler durchläuft eine Verifizierung, bevor Inserate veröffentlicht werden.",
  },
  {
    icon: Database,
    title: "Echte Fahrzeugdaten",
    text: "Preise, Laufleistung und Ausstattung stammen direkt aus der Händlerdatenbank.",
  },
  {
    icon: Calculator,
    title: "Transparente Finanzierung",
    text: "Rate, Zins und Gesamtkosten sofort berechnen – ohne versteckte Gebühren.",
  },
  {
    icon: Headphones,
    title: "Persönliche Beratung",
    text: "Direkter Kontakt zum Händler und Unterstützung durch AUTOVIA AI, rund um die Uhr.",
  },
];

export function TrustSection() {
  return (
    <div className="grid gap-px overflow-hidden rounded-lg border border-silver-500/35 bg-silver-500/30 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.title} className="bg-white p-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-navy-900 text-steel-300">
            <item.icon className="h-4.5 w-4.5" />
          </span>
          <h3 className="mt-4 font-display text-[15px] font-semibold text-navy-900">{item.title}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-silver-600">{item.text}</p>
        </div>
      ))}
    </div>
  );
}
