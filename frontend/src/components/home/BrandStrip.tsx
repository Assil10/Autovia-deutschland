import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { Manufacturer } from "@/lib/types";
import { cn } from "@/lib/utils";

export function BrandStrip({ manufacturers }: { manufacturers: Manufacturer[] }) {
  const popular = [...manufacturers].sort(
    (a, b) => Number(b.is_popular) - Number(a.is_popular) || b.vehicle_count - a.vehicle_count,
  );

  const brands = popular.slice(0, 15);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {brands.map((brand, index) => {
        const highlight = index < 5;
        return (
          <Link
            key={brand.id}
            to={`/fahrzeuge?manufacturer=${brand.slug}`}
            className={cn(
              "group relative flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-gradient-to-b from-navy-800/80 to-navy-900/90 text-center transition duration-200 hover:-translate-y-1 hover:border-steel/60 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steel focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950",
              highlight ? "col-span-1 py-7 lg:py-8" : "py-5",
            )}
          >
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-steel/0 to-steel/0 opacity-0 transition group-hover:from-steel/10 group-hover:to-transparent group-hover:opacity-100" />
            <img
              src={brand.logo_url ?? ""}
              alt={brand.name}
              className={cn(
                "relative object-contain brightness-110 transition duration-300 group-hover:scale-110",
                highlight ? "h-9 max-w-[100px]" : "h-7 max-w-[84px]",
              )}
            />
            <div className="relative">
              <p className="text-sm font-semibold text-white">{brand.name}</p>
              <p className="text-[11px] text-silver-400">{brand.vehicle_count} Fahrzeuge</p>
            </div>
            <ArrowUpRight className="absolute right-3 top-3 h-4 w-4 text-steel-300 opacity-0 transition group-hover:opacity-100" />
          </Link>
        );
      })}

      <Link
        to="/fahrzeuge"
        className="group flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-navy-900/60 py-5 text-center transition duration-200 hover:-translate-y-1 hover:border-steel/60 hover:bg-navy-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steel"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-steel/20 text-steel-300 transition group-hover:bg-steel group-hover:text-white">
          <ArrowUpRight className="h-4 w-4" />
        </span>
        <p className="text-sm font-semibold text-white">Alle Marken anzeigen</p>
        <p className="text-[11px] text-silver-400">{manufacturers.length} Hersteller</p>
      </Link>
    </div>
  );
}
