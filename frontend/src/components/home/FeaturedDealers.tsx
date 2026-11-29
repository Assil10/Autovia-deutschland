import { ArrowRight, MapPin, Star } from "lucide-react";
import { Link } from "react-router-dom";
import type { Dealer } from "@/lib/types";

export function FeaturedDealers({ dealers }: { dealers: Dealer[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {dealers.slice(0, 6).map((dealer) => (
        <Link
          key={dealer.id}
          to={`/haendler/${dealer.slug}`}
          className="group flex flex-col rounded-lg border border-silver-500/35 bg-white p-5 transition hover:border-steel/40 hover:shadow-card"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex h-14 w-28 items-center justify-start overflow-hidden rounded-sm bg-navy-900 px-3">
              {dealer.logo_url ? (
                <img src={dealer.logo_url} alt={dealer.name} className="max-h-9 max-w-full object-contain" />
              ) : (
                <span className="text-sm font-bold text-white">{dealer.name}</span>
              )}
            </div>
            <div className="flex items-center gap-1 rounded-sm bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-700">
              <Star className="h-3 w-3 fill-current" /> {dealer.rating.toFixed(1)}
            </div>
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-navy-900 transition group-hover:text-steel-700">
            {dealer.name}
          </h3>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-silver-600">
            <MapPin className="h-3.5 w-3.5 text-steel" /> {dealer.postal_code} {dealer.city}
          </p>
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-silver-600">{dealer.description}</p>
          <div className="mt-4 flex items-center justify-between border-t border-silver-300 pt-3 text-xs">
            <span className="text-silver-600">{dealer.vehicle_count} Fahrzeuge · {dealer.review_count} Bewertungen</span>
            <span className="inline-flex items-center gap-1 font-medium text-steel-700">
              Profil <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
