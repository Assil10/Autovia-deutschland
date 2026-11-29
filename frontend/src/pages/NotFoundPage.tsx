import { ArrowLeft, Compass, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  return (
    <div className="container flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center py-20 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-steel/10 text-steel">
        <Compass className="h-7 w-7" />
      </span>
      <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.22em] text-steel">Fehler 404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-navy-900 sm:text-5xl">
        Diese Seite gibt es nicht.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-silver-600">
        Möglicherweise wurde die Adresse falsch eingegeben oder das Inserat ist nicht mehr verfügbar. Finden Sie stattdessen den passenden Wagen in unserem Katalog.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/fahrzeuge">
          <Button size="lg"><Search className="h-4 w-4" /> Fahrzeuge suchen</Button>
        </Link>
        <Link to="/">
          <Button size="lg" variant="light"><ArrowLeft className="h-4 w-4" /> Zur Startseite</Button>
        </Link>
      </div>
    </div>
  );
}
