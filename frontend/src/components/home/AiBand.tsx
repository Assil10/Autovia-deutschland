import { ArrowRight, Bot, Check, Send, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export function AiBand() {
  return (
    <section className="relative overflow-hidden bg-midnight">
      <div className="absolute inset-0">
        <img src="/images/cars/car-31.jpg" alt="" className="h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-midnight via-midnight/95 to-midnight/60" />
      </div>

      <div className="container relative grid gap-12 py-16 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-24">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-steel/30 bg-steel/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-steel-300">
            <Sparkles className="h-3.5 w-3.5" /> AUTOVIA AI
          </div>
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
            Beschreiben Sie Ihr Fahrzeug.{" "}
            <br />
            Wir finden es.
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-silver-500 sm:text-[15px]">
            Kein stundenlanges Filtern. Sagen Sie einfach, was Sie suchen – die
            AUTOVIA KI übersetzt Ihre Wünsche in eine Datenbankabfrage und
            erklärt, warum jedes Fahrzeug passt.
          </p>

          <ul className="mt-7 space-y-3 text-sm text-silver-400">
            {[
              "Antwortet ausschließlich mit echten Inseraten aus der Datenbank",
              "Versteht Budget, Laufleistung, Kraftstoff, Getriebe und Karosserie",
              "Vergleicht Fahrzeuge und schlägt sinnvolle Alternativen vor",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-steel/20 text-steel-300">
                  <Check className="h-2.5 w-2.5" />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <Link
            to="/ai"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold text-navy-900 transition hover:bg-silver-300"
          >
            Jetzt beraten lassen <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="relative">
          <div className="absolute -inset-6 rounded-xl bg-steel/10 blur-2xl" />
          <div className="relative overflow-hidden rounded-lg border border-white/12 bg-navy-900/90 shadow-lift backdrop-blur">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-steel/20 text-steel-300">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">AUTOVIA AI</p>
                  <p className="text-[10px] text-emerald-400">● Datenbank verbunden</p>
                </div>
              </div>
              <span className="rounded-sm border border-white/15 px-2 py-0.5 text-[10px] text-silver-500">Demo</span>
            </div>

            <div className="space-y-4 p-5">
              <div className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-steel px-4 py-3 text-sm text-white">
                Ich suche einen zuverlässigen Kombi unter 25.000 €, mit Automatik und weniger als 100.000 km.
              </div>
              <div className="max-w-[92%] rounded-lg rounded-bl-sm border border-white/10 bg-navy-800 px-4 py-3 text-sm text-silver-400">
                <p>
                  Ich habe 2 passende Inserate gefunden. Beide liegen im Budget,
                  unter 100.000 km und bieten Automatik.
                </p>
                <div className="mt-3 rounded-md border border-white/10 bg-navy-900 p-2.5">
                  <div className="flex items-center gap-3">
                    <img src="/images/cars/car-15.jpg" alt="" className="h-12 w-16 rounded-sm object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">Škoda Octavia Combi</p>
                      <p className="text-[10px] text-silver-500">2.0 TDI · 213 PS · 36.917 km</p>
                    </div>
                    <p className="text-xs font-semibold text-white">24.285 €</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="flex items-center gap-2 rounded-md border border-white/12 bg-white/5 px-3 py-2.5">
                <span className="flex-1 text-xs text-silver-600">Frage zu Fahrzeugen stellen …</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-steel text-white">
                  <Send className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
