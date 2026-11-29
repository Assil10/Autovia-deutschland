import { Calculator, CheckCircle2, Info, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { FinancingCalculator } from "@/components/financing/FinancingCalculator";
import { PageHeader } from "@/components/layout/PageHeader";

export function FinancingPage() {
  const [searchParams] = useSearchParams();
  const initialPrice = Number(searchParams.get("price") ?? 32000);

  return (
    <>
      <PageHeader
        eyebrow="Finanzierung"
        title="Klar kalkulieren. Sicher entscheiden."
        description="Berechnen Sie in Sekunden Ihre monatliche Rate – inklusive Zinsen, Gesamtlaufzeit und vollständigem Tilgungsplan."
      />

      <div className="container py-10">
        <FinancingCalculator
          initialPrice={Number.isFinite(initialPrice) && initialPrice >= 1000 ? initialPrice : 32000}
          className="mx-auto max-w-5xl"
        />

        <div className="mx-auto mt-10 grid max-w-5xl gap-5 sm:grid-cols-3">
          {[
            {
              icon: Calculator,
              title: "Sofortiges Ergebnis",
              text: "Die Rate wird direkt im Browser berechnet und zeigt Ihnen Zins und Gesamtkosten transparent an.",
            },
            {
              icon: ShieldCheck,
              title: "Unverbindlich",
              text: "Die Berechnung ist kostenfrei und verpflichtet Sie zu keinem Vertragsabschluss.",
            },
            {
              icon: CheckCircle2,
              title: "Individuell anpassbar",
              text: "Ändern Sie Anzahlung, Zinssatz und Laufzeit – das Ergebnis aktualisiert sich automatisch.",
            },
          ].map((item) => (
            <div key={item.title} className="surface p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-steel/10 text-steel-700">
                <item.icon className="h-4.5 w-4.5" />
              </span>
              <h3 className="mt-3 font-display text-[15px] font-semibold text-navy-900">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-silver-600">{item.text}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-10 max-w-5xl rounded-lg border border-steel/25 bg-steel/5 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-navy-900">
            <Info className="h-4.5 w-4.5 text-steel" /> Häufige Fragen zur Finanzierung
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-silver-600">
            <div>
              <p className="font-semibold text-navy-900">Wie wird die monatliche Rate berechnet?</p>
              <p>Wir verwenden die Annuitätenformel. Zins und Tilgung bleiben über die gesamte Laufzeit konstant, der Zinsanteil sinkt mit jeder Rate.</p>
            </div>
            <div>
              <p className="font-semibold text-navy-900">Welche Angaben brauche ich?</p>
              <p>Fahrzeugpreis, Anzahlung, gewünschter Sollzins und Laufzeit. Alle Werte lassen Sie jederzeit ändern.</p>
            </div>
            <div>
              <p className="font-semibold text-navy-900">Ist das ein verbindliches Angebot?</p>
              <p>Nein. Die Berechnung dient der Orientierung. Die konkreten Konditionen erhalten Sie vom jeweiligen Händler oder Ihrer Bank.</p>
            </div>
          </div>
          <p className="mt-5 text-xs text-silver-600">
            Sie suchen noch ein Fahrzeug? <Link to="/fahrzeuge" className="font-medium text-steel-700 underline underline-offset-2">Zum Fahrzeugkatalog</Link>
          </p>
        </div>
      </div>
    </>
  );
}
