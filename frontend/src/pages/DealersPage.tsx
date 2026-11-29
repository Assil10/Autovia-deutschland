import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Search, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import api from "@/lib/api";
import type { Dealer } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export function DealersPage() {
  const [query, setQuery] = useState("");
  const { data: dealers = [], isLoading } = useQuery({
    queryKey: ["dealers"],
    queryFn: async () => {
      const { data } = await api.get<Dealer[]>("/dealers");
      return data;
    },
  });

  const filtered = dealers.filter((dealer) => {
    const haystack = `${dealer.name} ${dealer.city ?? ""} ${dealer.postal_code ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  return (
    <>
      <PageHeader
        eyebrow="Händlerverzeichnis"
        title="Geprüfte Händler aus ganz Deutschland."
        description="Alle Partner auf AUTOVIA durchlaufen eine Verifizierung. Finden Sie einen Händler in Ihrer Nähe."
      />

      <div className="container py-10">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-600" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Händler, Stadt oder PLZ suchen"
              className="h-11 w-full rounded-md border border-silver-500/70 bg-white pl-10 pr-3 text-sm focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
            />
          </div>
          <p className="text-sm text-silver-600">
            {formatNumber(filtered.length)} {filtered.length === 1 ? "Händler" : "Händler"}
          </p>
        </div>

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-64 animate-pulse-soft rounded-lg bg-silver-300/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState title="Kein Händler gefunden" description="Versuchen Sie einen anderen Suchbegriff." />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((dealer) => (
              <Link
                key={dealer.id}
                to={`/haendler/${dealer.slug}`}
                className="group flex flex-col rounded-lg border border-silver-500/35 bg-white p-5 transition hover:-translate-y-0.5 hover:border-steel/40 hover:shadow-card"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-14 w-28 items-center justify-start overflow-hidden rounded-sm bg-navy-900 px-3">
                    {dealer.logo_url ? (
                      <img src={dealer.logo_url} alt={dealer.name} className="max-h-9 max-w-full object-contain" />
                    ) : (
                      <span className="text-xs font-bold text-white">{dealer.name}</span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
                    <Star className="h-3 w-3 fill-current" /> {dealer.rating.toFixed(1)}
                  </span>
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-navy-900 transition group-hover:text-steel-700">{dealer.name}</h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-silver-600">
                  <MapPin className="h-3.5 w-3.5 text-steel" /> {dealer.postal_code} {dealer.city}
                </p>
                <p className="mt-3 line-clamp-2 flex-1 text-[13px] leading-relaxed text-silver-600">{dealer.description}</p>
                <div className="mt-5 flex items-center justify-between border-t border-silver-300 pt-3 text-xs">
                  <span className="text-silver-600">{dealer.vehicle_count} Fahrzeuge · {dealer.review_count} Bewertungen</span>
                  <span className="inline-flex items-center gap-1 font-medium text-steel-700">
                    Profil ansehen <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
