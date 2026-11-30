import { Calendar, Fuel, Gauge, Heart, MapPin, Settings2, Zap } from "lucide-react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import type { Favorite, VehicleCard as VehicleCardType } from "@/lib/types";
import { cn, conditionLabel, formatKm, formatNumber, formatPrice } from "@/lib/utils";

const DAY = 24 * 60 * 60 * 1000;

function savedDate(value: string) {
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit" }).format(new Date(value));
}

function isRecentlyAdded(value: string) {
  return Date.now() - new Date(value).getTime() <= 7 * DAY;
}

function vehicleStatus(status: string) {
  if (status === "sold") return { label: "Verkauft", tone: "is-danger" };
  if (status === "reserved") return { label: "Reserviert", tone: "is-warning" };
  return { label: "Verfügbar", tone: "is-success" };
}

export function CompactFavoriteCard({ favorite, index = 0 }: { favorite: Favorite; index?: number }) {
  const vehicle = favorite.vehicle;

  return (
    <Link
      to={`/fahrzeuge/${vehicle.id}`}
      className="private-compact-card group"
      style={{ "--reveal-delay": `${index * 55}ms` } as CSSProperties}
      aria-label={`${vehicle.title} von ${vehicle.manufacturer.name} ansehen`}
    >
      <div className="relative">
        <VehicleImage
          src={vehicle.primary_image}
          alt={`${vehicle.title} ${vehicle.variant ?? ""}`}
          className="aspect-[16/10] w-full"
        />
        <span className="private-type-badge">{conditionLabel(vehicle.condition)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="private-eyebrow-inline">{vehicle.manufacturer.name}</p>
        <h4 className="private-vehicle-title">{vehicle.title}</h4>
        <p className="private-vehicle-variant">{vehicle.variant}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="private-price text-[17px]">{formatPrice(vehicle.price)}</span>
          <Heart className="h-4 w-4 shrink-0 fill-current text-steel-300" aria-hidden="true" />
        </div>
      </div>
    </Link>
  );
}

export function WishlistCard({
  favorite,
  index = 0,
  layout = "grid",
  selected,
  selectionDisabled,
  note,
  onToggleSelect,
  onRemove,
  onNoteChange,
  onRequest,
}: {
  favorite: Favorite;
  index?: number;
  layout?: "grid" | "list";
  selected: boolean;
  selectionDisabled: boolean;
  note: string;
  onToggleSelect: (vehicleId: string) => void;
  onRemove: (favorite: Favorite) => void;
  onNoteChange: (favoriteId: string, value: string) => void;
  onRequest: (vehicle: VehicleCardType) => void;
}) {
  const vehicle = favorite.vehicle;
  const status = vehicleStatus(vehicle.status);
  const sold = vehicle.status === "sold";
  const newlyAdded = isRecentlyAdded(favorite.created_at);

  return (
    <article
      className={cn(
        "private-vehicle-card private-reveal",
        layout === "list" && "is-list",
        sold && "is-sold",
      )}
      style={{ "--reveal-delay": `${Math.min(index, 11) * 55}ms` } as CSSProperties}
    >
      <div className="private-vehicle-media">
        <VehicleImage
          src={vehicle.primary_image}
          alt={`${vehicle.title} ${vehicle.variant ?? ""}`}
          className="h-full w-full"
        />
        <span className="private-type-badge">{conditionLabel(vehicle.condition)}</span>
        <span className={cn("private-pill", status.tone, "absolute right-3 top-3")}>{status.label}</span>
        {newlyAdded && <span className="private-type-badge left-3 top-[46px]">Neu hinzugefügt</span>}
      </div>

      <div className="private-vehicle-body">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <p className="private-eyebrow-inline">{vehicle.manufacturer.name}</p>
          <label className="private-checkbox-label">
            <input
              type="checkbox"
              checked={selected}
              disabled={selectionDisabled && !selected}
              onChange={() => onToggleSelect(vehicle.id)}
              aria-label={`${vehicle.title} zum Vergleich auswählen`}
            />
            Vergleich
          </label>
        </div>

        <Link to={`/fahrzeuge/${vehicle.id}`} className="min-w-0" aria-label={`${vehicle.title} ansehen`}>
          <h3 className="private-vehicle-title">{vehicle.title}</h3>
        </Link>
        <p className="private-vehicle-variant">{vehicle.variant}</p>

        <div className="private-specs">
          <span className="inline-flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" />{formatKm(vehicle.mileage_km)}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" />{vehicle.registration_year ?? "–"}</span>
          <span className="inline-flex items-center gap-1.5"><Fuel className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" />{vehicle.fuel_type}</span>
          <span className="inline-flex items-center gap-1.5"><Settings2 className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" />{vehicle.transmission}</span>
          <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" />{formatNumber(vehicle.power_ps)} PS</span>
        </div>

        <p className="private-saved-date inline-flex items-center gap-1.5">
          <MapPin className="h-3 w-3 shrink-0 text-steel-300" aria-hidden="true" />
          <span className="truncate">{vehicle.location_postal_code} {vehicle.location_city} · {vehicle.dealer.name}</span>
        </p>
        <p className="private-saved-date">Gemerkt am {savedDate(favorite.created_at)}.</p>

        <label className="private-note">
          <span>Private Notiz</span>
          <input
            value={note}
            maxLength={120}
            placeholder="Notiz hinzufügen"
            onChange={(event) => onNoteChange(favorite.id, event.target.value)}
            aria-label={`Private Notiz für ${vehicle.title}`}
          />
        </label>

        <div className="private-vehicle-footer">
          <div className="min-w-0">
            <span className="private-price">{formatPrice(vehicle.price)}</span>
            <span className="private-price-note">inkl. MwSt.</span>
          </div>
          <button
            type="button"
            className="private-icon-button"
            onClick={() => onRemove(favorite)}
            aria-label={`${vehicle.title} aus der Merkliste entfernen`}
          >
            <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>
        </div>

        {sold && (
          <Link
            to={`/fahrzeuge?manufacturer=${encodeURIComponent(vehicle.manufacturer.slug)}`}
            className="private-link mt-2 inline-block"
          >
            Ähnliche Fahrzeuge ansehen
          </Link>
        )}

        <div className="private-action-row">
          <button type="button" className="private-btn private-btn-primary" onClick={() => onRequest(vehicle)}>
            Händler anfragen
          </button>
        </div>
      </div>
    </article>
  );
}

export function PrivateVehicleSkeleton({ layout = "grid" }: { layout?: "grid" | "list" }) {
  return (
    <div className={cn("private-skeleton overflow-hidden", layout === "list" && "is-list")}>
      <div className="private-skeleton-bar aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-4">
        <div className="private-skeleton-bar h-3 w-1/2" />
        <div className="private-skeleton-bar h-4 w-3/4" />
        <div className="private-skeleton-bar h-3 w-full" />
        <div className="private-skeleton-bar h-6 w-1/3" />
      </div>
    </div>
  );
}
