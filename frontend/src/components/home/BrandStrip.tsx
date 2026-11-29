import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Manufacturer } from "@/lib/types";

export function BrandStrip({ manufacturers }: { manufacturers: Manufacturer[] }) {
  const popular = [...manufacturers].sort((a, b) => Number(b.is_popular) - Number(a.is_popular) || b.vehicle_count - a.vehicle_count);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {popular.slice(0, 15).map((brand) => (
        <Link
          key={brand.id}
          to={`/fahrzeuge?manufacturer=${brand.slug}`}
          className="group relative flex h-28 flex-col items-center justify-center gap-3 rounded-md border border-white/10 bg-navy-800/70 transition hover:border-steel/40 hover:bg-navy-700"
        >
          <img
            src={brand.logo_url ?? ""}
            alt={brand.name}
            className="h-7 max-w-[84px] object-contain opacity-80 transition group-hover:opacity-100"
          />
          <div className="text-center">
            <p className="text-xs font-medium text-white">{brand.name}</p>
            <p className="text-[10px] text-silver-600">{brand.vehicle_count} Fahrzeuge</p>
          </div>
          <ArrowUpRight className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-silver-600 opacity-0 transition group-hover:opacity-100" />
        </Link>
      ))}
    </div>
  );
}
