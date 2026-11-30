import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookmarkPlus, ChevronDown, LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { VehicleCardSkeleton } from "@/components/ui/Skeleton";
import { FilterSidebar } from "@/components/vehicles/FilterSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { FilterOptions, Page, SavedSearch, VehicleCard as VehicleCardType } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

const SORT_OPTIONS = [
  { value: "newest", label: "Neueste zuerst" },
  { value: "price_asc", label: "Preis aufsteigend" },
  { value: "price_desc", label: "Preis absteigend" },
  { value: "mileage_asc", label: "Geringste Laufleistung" },
  { value: "power_desc", label: "Höchste Leistung" },
  { value: "relevance", label: "Relevanz" },
];

const FILTER_KEYS = [
  "q", "manufacturer", "model", "condition", "fuel_type", "transmission", "body_type",
  "price_min", "price_max", "mileage_max", "year_min", "year_max", "power_min",
  "city", "postal_code", "radius_km", "dealer", "featured", "sort",
];

export function VehiclesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [mobileFilters, setMobileFilters] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [searchName, setSearchName] = useState("");
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const queryParams = useMemo(() => {
    const params = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    });
    params.set("page", searchParams.get("page") ?? "1");
    params.set("page_size", "24");
    return params;
  }, [searchParams]);

  const vehiclesQuery = useQuery({
    queryKey: ["vehicles", queryParams.toString()],
    queryFn: async () => {
      const { data } = await api.get<Page<VehicleCardType>>("/vehicles", { params: queryParams });
      return data;
    },
  });

  const filtersQuery = useQuery({
    queryKey: ["vehicle-filters"],
    queryFn: async () => {
      const { data } = await api.get<FilterOptions>("/vehicles/filters");
      return data;
    },
    staleTime: 5 * 60_000,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const filters: Record<string, string> = {};
      FILTER_KEYS.forEach((key) => {
        const value = searchParams.get(key);
        if (value) filters[key] = value;
      });
      const { data } = await api.post<SavedSearch>("/saved-searches", {
        name: searchName.trim(),
        filters,
        result_count: vehiclesQuery.data?.total ?? 0,
      });
      return data;
    },
    onSuccess: () => {
      toast("Suche wurde in Ihrem Konto gespeichert.");
      setSaveOpen(false);
      setSearchName("");
      queryClient.invalidateQueries({ queryKey: ["saved-searches"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setSearchParams(next);
  };

  const reset = () => setSearchParams(new URLSearchParams());
  const data = vehiclesQuery.data;
  const activeCount = FILTER_KEYS.filter((key) => key !== "sort" && searchParams.get(key)).length;

  return (
    <>
      <PageHeader
        eyebrow="Fahrzeugkatalog"
        title="Finden Sie Ihr nächstes Fahrzeug."
        description="Durchsuchen Sie 500 geprüfte Neu- und Gebrauchtwagen. Alle Filter lassen sich direkt in der URL teilen."
      />

      <div className="container py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
          <FilterSidebar
            options={filtersQuery.data}
            values={searchParams}
            setParam={setParam}
            reset={reset}
            resultCount={data?.total}
            className="hidden lg:block lg:self-start lg:sticky lg:top-24"
          />

          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-navy-900">
                  {vehiclesQuery.isLoading ? "Fahrzeuge werden geladen …" : `${formatNumber(data?.total ?? 0)} Fahrzeuge gefunden`}
                </p>
                <p className="mt-0.5 text-xs text-silver-600">
                  Seite {data?.page ?? 1} von {Math.max(1, data?.pages ?? 1)} · {activeCount} aktive {activeCount === 1 ? "Filter" : "Filter"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFilters(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-silver-500/60 bg-white px-3 text-sm font-medium text-navy-800 lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" /> Filter
                  {activeCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1 text-[10px] text-white">
                      {activeCount}
                    </span>
                  )}
                </button>

                <div className="relative">
                  <select
                    value={searchParams.get("sort") ?? "newest"}
                    onChange={(event) => setParam("sort", event.target.value === "newest" ? null : event.target.value)}
                    className="h-10 appearance-none rounded-md border border-silver-500/60 bg-white pl-3 pr-9 text-sm text-navy-800 focus:border-steel focus:outline-none"
                    aria-label="Sortierung"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-600" />
                </div>

                <div className="hidden items-center rounded-md border border-silver-500/60 bg-white p-1 sm:flex">
                  {([
                    { value: "grid", icon: LayoutGrid, label: "Kachelansicht" },
                    { value: "list", icon: List, label: "Listenansicht" },
                  ] as const).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setLayout(option.value)}
                      aria-label={option.label}
                      aria-pressed={layout === option.value}
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-sm transition",
                        layout === option.value ? "bg-navy-900 text-white" : "text-silver-600 hover:text-navy-900",
                      )}
                    >
                      <option.icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>

                <Button
                  variant="light"
                  size="sm"
                  onClick={() => {
                    if (!user) {
                      toast("Bitte melden Sie sich an, um Suchen zu speichern.", "info");
                      return;
                    }
                    setSaveOpen(true);
                  }}
                >
                  <BookmarkPlus className="h-4 w-4" /> Suche speichern
                </Button>
              </div>
            </div>

            {activeCount > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2">
                {FILTER_KEYS.filter((key) => key !== "sort" && searchParams.get(key)).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setParam(key, null)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-steel/30 bg-steel/10 px-3 py-1 text-xs font-medium text-steel-700 transition hover:bg-steel/20"
                  >
                    {keyLabel(key)}: {searchParams.get(key)}
                    <X className="h-3 w-3" />
                  </button>
                ))}
                <button type="button" onClick={reset} className="text-xs font-medium text-silver-600 underline underline-offset-2 hover:text-navy-900">
                  Alle entfernen
                </button>
              </div>
            )}

            {vehiclesQuery.isError ? (
              <EmptyState
                title="Fahrzeuge konnten nicht geladen werden"
                description={getApiError(vehiclesQuery.error)}
                action={<Button onClick={() => vehiclesQuery.refetch()}>Erneut versuchen</Button>}
              />
            ) : vehiclesQuery.isLoading ? (
              <div className={cn("grid gap-5", layout === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
                {Array.from({ length: 9 }, (_, index) => <VehicleCardSkeleton key={index} />)}
              </div>
            ) : data && data.items.length > 0 ? (
              <>
                <div className={cn("grid gap-5", layout === "grid" ? "sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1")}>
                  {data.items.map((vehicle) => (
                    <VehicleCard key={vehicle.id} vehicle={vehicle} layout={layout} />
                  ))}
                </div>
                <div className="mt-10">
                  <Pagination
                    page={data.page}
                    pages={data.pages}
                    onChange={(page) => {
                      const next = new URLSearchParams(searchParams);
                      next.set("page", String(page));
                      setSearchParams(next);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </div>
              </>
            ) : (
              <EmptyState
                title="Keine Fahrzeuge gefunden"
                description="Passen Sie Ihre Filter an oder setzen Sie die Suche zurück, um mehr Ergebnisse zu sehen."
                action={<Button onClick={reset}>Filter zurücksetzen</Button>}
              />
            )}
          </div>
        </div>
      </div>

      {mobileFilters && (
        <div className="fixed inset-0 z-[80] bg-midnight/60 backdrop-blur-sm lg:hidden">
          <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-light shadow-lift">
            <div className="flex items-center justify-between border-b border-silver-300 bg-white px-5 py-4">
              <span className="font-display text-base font-semibold text-navy-900">Filter</span>
              <button type="button" onClick={() => setMobileFilters(false)} aria-label="Filter schließen" className="rounded-md p-1.5 text-silver-600 hover:bg-silver-200">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <FilterSidebar
                options={filtersQuery.data}
                values={searchParams}
                setParam={setParam}
                reset={reset}
                resultCount={data?.total}
              />
            </div>
            <div className="border-t border-silver-300 bg-white p-4">
              <Button className="w-full" onClick={() => setMobileFilters(false)}>
                {data?.total ?? 0} Fahrzeuge anzeigen
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Suche speichern"
        description="Finden Sie Ihre Filter jederzeit in Ihrem Konto wieder."
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (searchName.trim().length < 2) return;
            saveMutation.mutate();
          }}
        >
          <Input
            label="Name der Suche"
            placeholder="z. B. Kombi unter 25.000 €"
            value={searchName}
            onChange={(event) => setSearchName(event.target.value)}
            required
          />
          <p className="rounded-md bg-silver-200/70 px-3 py-2 text-xs text-silver-600">
            Gespeichert werden {activeCount} Filter. Ergebnis: {data?.total ?? 0} Fahrzeuge.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="light" onClick={() => setSaveOpen(false)}>Abbrechen</Button>
            <Button type="submit" disabled={saveMutation.isPending || searchName.trim().length < 2}>
              {saveMutation.isPending ? "Speichern …" : "Suche speichern"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function keyLabel(key: string): string {
  const labels: Record<string, string> = {
    q: "Suche", manufacturer: "Marke", model: "Modell", condition: "Zustand",
    fuel_type: "Kraftstoff", transmission: "Getriebe", body_type: "Karosserie",
    price_min: "Preis ab", price_max: "Preis bis", mileage_max: "km bis",
    year_min: "Baujahr ab", year_max: "Baujahr bis", power_min: "Leistung",
    city: "Stadt", postal_code: "PLZ", radius_km: "Umkreis", dealer: "Händler", featured: "Empfohlen",
  };
  return labels[key] ?? key;
}
