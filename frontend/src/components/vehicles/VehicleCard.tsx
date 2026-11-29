import { Calendar, Fuel, Gauge, MapPin, Settings2, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { CompareButton } from "@/components/vehicles/CompareButton";
import { FavoriteButton } from "@/components/vehicles/FavoriteButton";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import type { VehicleCard as VehicleCardType } from "@/lib/types";
import { cn, conditionLabel, formatKm, formatNumber, formatPrice } from "@/lib/utils";

function Spec({ icon: Icon, children }: { icon: typeof Gauge; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-silver-600">
      <Icon className="h-3.5 w-3.5 text-steel" />
      {children}
    </span>
  );
}

export function VehicleCard({
  vehicle,
  layout = "grid",
  className,
}: {
  vehicle: VehicleCardType;
  layout?: "grid" | "list";
  className?: string;
}) {
  const href = `/fahrzeuge/${vehicle.id}`;
  const isNew = vehicle.condition === "new";

  if (layout === "list") {
    return (
      <article
        className={cn(
          "group grid overflow-hidden rounded-lg border border-silver-500/35 bg-white transition duration-300 hover:border-steel/40 hover:shadow-card sm:grid-cols-[300px_1fr]",
          className,
        )}
      >
        <Link to={href} className="relative block">
          <VehicleImage
            src={vehicle.primary_image}
            alt={`${vehicle.title} ${vehicle.variant ?? ""}`}
            className="aspect-[16/10] h-full w-full sm:aspect-auto"
            imgClassName="transition duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            <Badge tone={isNew ? "dark" : "neutral"}>{conditionLabel(vehicle.condition)}</Badge>
            {vehicle.is_featured && <Badge tone="steel">Empfohlen</Badge>}
          </div>
          <div className="absolute right-3 top-3">
            <FavoriteButton vehicleId={vehicle.id} initialFavorite={vehicle.is_favorite} />
          </div>
        </Link>

        <div className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-steel">{vehicle.manufacturer.name}</p>
                <Link to={href}>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-navy-900 transition group-hover:text-steel-700">
                    {vehicle.title}
                  </h3>
                </Link>
                <p className="mt-0.5 text-sm text-silver-600">{vehicle.variant}</p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-semibold text-navy-900">{formatPrice(vehicle.price)}</p>
                <p className="text-[11px] text-silver-600">inkl. MwSt.</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <Spec icon={Gauge}>{formatKm(vehicle.mileage_km)}</Spec>
              <Spec icon={Calendar}>{vehicle.registration_year ?? "–"}</Spec>
              <Spec icon={Fuel}>{vehicle.fuel_type}</Spec>
              <Spec icon={Settings2}>{vehicle.transmission}</Spec>
              <Spec icon={Zap}>{vehicle.power_ps} PS</Spec>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-silver-300 pt-3">
            <p className="inline-flex items-center gap-1.5 text-xs text-silver-600">
              <MapPin className="h-3.5 w-3.5 text-steel" />
              {vehicle.location_postal_code} {vehicle.location_city} · {vehicle.dealer.name}
            </p>
            <CompareButton vehicleId={vehicle.id} label />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-silver-500/35 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-steel/40 hover:shadow-card",
        className,
      )}
    >
      <Link to={href} className="relative block overflow-hidden">
        <VehicleImage
          src={vehicle.primary_image}
          alt={`${vehicle.title} ${vehicle.variant ?? ""}`}
          className="aspect-[16/10] w-full"
          imgClassName="transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-midnight/40 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <Badge tone={isNew ? "dark" : "neutral"}>{conditionLabel(vehicle.condition)}</Badge>
          {vehicle.is_featured && <Badge tone="steel">Empfohlen</Badge>}
        </div>
        <div className="absolute right-3 top-3">
          <FavoriteButton vehicleId={vehicle.id} initialFavorite={vehicle.is_favorite} />
        </div>
        <span className="absolute bottom-3 right-3 rounded-sm bg-midnight/70 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
          {vehicle.body_type}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-steel">{vehicle.manufacturer.name}</p>
        <Link to={href}>
          <h3 className="mt-0.5 line-clamp-1 font-display text-[17px] font-semibold text-navy-900 transition group-hover:text-steel-700">
            {vehicle.title}
          </h3>
        </Link>
        <p className="mt-0.5 line-clamp-1 text-[13px] text-silver-600">{vehicle.variant}</p>

        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-y border-silver-300 py-3">
          <Spec icon={Gauge}>{formatKm(vehicle.mileage_km)}</Spec>
          <Spec icon={Calendar}>{vehicle.registration_year ?? "–"}</Spec>
          <Spec icon={Fuel}>{vehicle.fuel_type}</Spec>
          <Spec icon={Settings2}>{vehicle.transmission}</Spec>
          <Spec icon={Zap}>{formatNumber(vehicle.power_ps)} PS</Spec>
          <span className="text-xs text-silver-600">{vehicle.body_type}</span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="font-display text-xl font-semibold tracking-tight text-navy-900">{formatPrice(vehicle.price)}</p>
            <p className="text-[11px] text-silver-600">inkl. MwSt.</p>
          </div>
          <CompareButton vehicleId={vehicle.id} />
        </div>
        <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-silver-600">
          <MapPin className="h-3 w-3 text-steel" />
          <span className="truncate">{vehicle.location_postal_code} {vehicle.location_city} · {vehicle.dealer.name}</span>
        </p>
      </div>
    </article>
  );
}
