import { ArrowRight, Check, GitCompareArrows, Plus, Trash2, X } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { useCompare } from "@/contexts/CompareContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { VehicleCard as VehicleCardType } from "@/lib/types";
import { cn, conditionLabel, formatKm, formatPrice } from "@/lib/utils";
import { useMutation } from "@tanstack/react-query";

export function ComparePage() {
  const { ids, remove, clear } = useCompare();
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ id: string | null; vehicles: VehicleCardType[] }>("/comparisons", {
        vehicle_ids: ids,
      });
      return data.vehicles;
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  useEffect(() => {
    if (ids.length > 0) mutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(",")]);

  const vehicles = mutation.data ?? [];
  const validVehicles = vehicles.filter((vehicle) => ids.includes(vehicle.id));
  const minPrice = Math.min(...validVehicles.map((v) => v.price));
  const minMileage = Math.min(...validVehicles.map((v) => v.mileage_km));
  const maxPower = Math.max(...validVehicles.map((v) => v.power_ps));

  const rows: Array<{
    label: string;
    values: (vehicle: VehicleCardType) => string;
    best?: (vehicle: VehicleCardType) => boolean;
  }> = [
    { label: "Preis", values: (v) => formatPrice(v.price), best: (v) => v.price === minPrice },
    { label: "Zustand", values: (v) => conditionLabel(v.condition) },
    { label: "Laufleistung", values: (v) => formatKm(v.mileage_km), best: (v) => v.mileage_km === minMileage },
    { label: "Erstzulassung", values: (v) => String(v.registration_year ?? "–") },
    { label: "Kraftstoff", values: (v) => v.fuel_type },
    { label: "Getriebe", values: (v) => v.transmission },
    { label: "Leistung", values: (v) => `${v.power_ps} PS (${v.power_kw} kW)`, best: (v) => v.power_ps === maxPower },
    { label: "Karosserie", values: (v) => v.body_type },
    { label: "Standort", values: (v) => `${v.location_postal_code} ${v.location_city}` },
    { label: "Händler", values: (v) => v.dealer.name },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Fahrzeugvergleich"
        title="Drei Fahrzeuge. Ein klarer Überblick."
        description="Vergleichen Sie Preise, Laufleistung und Ausstattung direkt nebeneinander – bis zu drei Inserate gleichzeitig."
      />

      <div className="container py-10">
        {ids.length === 0 ? (
          <EmptyState
            icon={GitCompareArrows}
            title="Noch keine Fahrzeuge im Vergleich"
            description="Fügen Sie bis zu drei Fahrzeuge aus dem Katalog hinzu und vergleichen Sie die wichtigsten Daten direkt nebeneinander."
            action={<Link to="/fahrzeuge"><Button>Fahrzeuge entdecken <ArrowRight className="h-4 w-4" /></Button></Link>}
          />
        ) : mutation.isError ? (
          <EmptyState
            title="Vergleich konnte nicht geladen werden"
            description={getApiError(mutation.error)}
            action={<Button onClick={() => mutation.mutate()}>Erneut versuchen</Button>}
          />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-silver-600">{ids.length} von 3 Plätzen belegt</p>
              <div className="flex items-center gap-2">
                <Link to="/fahrzeuge"><Button variant="light" size="sm"><Plus className="h-4 w-4" /> Fahrzeug hinzufügen</Button></Link>
                <Button variant="ghost" size="sm" onClick={() => { clear(); toast("Vergleich geleert."); }}>
                  <Trash2 className="h-4 w-4" /> Alle entfernen
                </Button>
              </div>
            </div>

            {mutation.isPending && validVehicles.length === 0 ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {ids.map((id) => <div key={id} className="h-80 animate-pulse-soft rounded-lg bg-silver-300/60" />)}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-silver-500/35 bg-white">
                <div className="min-w-[720px]">
                  <div
                    className="grid border-b border-silver-300 bg-light"
                    style={{ gridTemplateColumns: `160px repeat(${Math.max(validVehicles.length, 1)}, minmax(0, 1fr))` }}
                  >
                    <div className="flex items-center px-4 py-4 text-[11px] font-semibold uppercase tracking-wide text-silver-600">Merkmal</div>
                    {validVehicles.map((vehicle) => (
                      <div key={vehicle.id} className="relative border-l border-silver-300 p-4">
                        <button
                          type="button"
                          onClick={() => { remove(vehicle.id); toast("Fahrzeug entfernt."); }}
                          className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/85 text-silver-600 transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`${vehicle.title} entfernen`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <Link to={`/fahrzeuge/${vehicle.id}`} className="block">
                          <VehicleImage src={vehicle.primary_image} alt={vehicle.title} className="aspect-[16/10] w-full rounded-md" />
                          <p className="mt-3 line-clamp-1 text-sm font-semibold text-navy-900 hover:text-steel-700">{vehicle.title}</p>
                          <p className="mt-0.5 line-clamp-1 text-xs text-silver-600">{vehicle.variant}</p>
                        </Link>
                      </div>
                    ))}
                    {Array.from({ length: Math.max(0, ids.length - validVehicles.length) }, (_, index) => (
                      <div key={index} className="border-l border-silver-300 p-4">
                        <div className="flex aspect-[16/10] items-center justify-center rounded-md border border-dashed border-silver-500 bg-light text-xs text-silver-600">
                          Nicht verfügbar
                        </div>
                      </div>
                    ))}
                  </div>

                  {rows.map((row, index) => (
                    <div
                      key={row.label}
                      className={cn("grid", index % 2 === 1 && "bg-light/60", "border-b border-silver-300/70 last:border-b-0")}
                      style={{ gridTemplateColumns: `160px repeat(${Math.max(validVehicles.length, 1)}, minmax(0, 1fr))` }}
                    >
                      <div className="px-4 py-3.5 text-xs font-medium text-silver-600">{row.label}</div>
                      {validVehicles.map((vehicle) => (
                        <div key={vehicle.id} className="border-l border-silver-300/70 px-4 py-3.5 text-sm text-navy-900">
                          <span className="flex items-center gap-2">
                            {row.values(vehicle)}
                            {row.best?.(vehicle) && validVehicles.length > 1 && (
                              <Badge tone="success" className="px-1.5 py-0 text-[9px]"><Check className="h-2.5 w-2.5" /> Top</Badge>
                            )}
                          </span>
                        </div>
                      ))}
                      {Array.from({ length: Math.max(0, ids.length - validVehicles.length) }, (_, i) => (
                        <div key={i} className="border-l border-silver-300/70 px-4 py-3.5 text-sm text-silver-600">–</div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {validVehicles.length > 0 && (
              <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-lg border border-silver-500/35 bg-white p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="font-display text-lg font-semibold text-navy-900">Und jetzt?</p>
                  <p className="mt-1 text-sm text-silver-600">Berechnen Sie die monatliche Rate oder fragen Sie den Händler direkt an.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/finanzierung?price=${minPrice}`}><Button variant="light">Finanzierung berechnen</Button></Link>
                  <Link to={`/fahrzeuge/${validVehicles.find((v) => v.price === minPrice)?.id ?? validVehicles[0].id}`}>
                    <Button>Günstigstes Fahrzeug ansehen <ArrowRight className="h-4 w-4" /></Button>
                  </Link>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
