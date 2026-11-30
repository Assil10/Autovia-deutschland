import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  GitCompareArrows,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  Share2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { CountUpNumber } from "@/components/private/CountUpNumber";
import { PrivateHero } from "@/components/private/PrivateHero";
import { PrivateVehicleSkeleton, WishlistCard } from "@/components/private/PrivateVehicleCards";
import { useAuth } from "@/contexts/AuthContext";
import { useCompare } from "@/contexts/CompareContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { Favorite, Page, VehicleCard } from "@/lib/types";
import { cn, conditionLabel, formatKm, formatPrice } from "@/lib/utils";
import "@/styles/private-area.css";

const NOTES_KEY = "autovia_favorite_notes";

type ConditionFilter = "all" | "new" | "used";
type SortKey = "recent" | "price_asc" | "price_desc" | "mileage" | "year";
type Layout = "grid" | "list";

function loadNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const entries = Object.entries(parsed).filter(([, value]) => typeof value === "string") as [string, string][];
    return Object.fromEntries(entries);
  } catch {
    return {};
  }
}

function savedDate(value: string) {
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit" }).format(new Date(value));
}

function SuggestionCard({ vehicle, index }: { vehicle: VehicleCard; index: number }) {
  return (
    <Link
      to={`/fahrzeuge/${vehicle.id}`}
      className="private-compact-card"
      style={{ "--reveal-delay": `${index * 55}ms` } as CSSProperties}
      aria-label={`${vehicle.title} von ${vehicle.manufacturer.name} ansehen`}
    >
      <div className="relative">
        <VehicleImage src={vehicle.primary_image} alt={`${vehicle.title} ${vehicle.variant ?? ""}`} className="aspect-[16/10] w-full" />
        <span className="private-type-badge">{conditionLabel(vehicle.condition)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="private-eyebrow-inline">{vehicle.manufacturer.name}</p>
        <h3 className="private-vehicle-title">{vehicle.title}</h3>
        <p className="private-vehicle-variant">{vehicle.variant}</p>
        <p className="mt-2 text-[11px] text-[var(--private-soft)]">{formatKm(vehicle.mileage_km)} · {vehicle.registration_year ?? "–"}</p>
        <span className="private-price mt-auto pt-4 text-[17px]">{formatPrice(vehicle.price)}</span>
      </div>
    </Link>
  );
}

export function FavoritesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const compare = useCompare();
  const [search, setSearch] = useState("");
  const [condition, setCondition] = useState<ConditionFilter>("all");
  const [brand, setBrand] = useState("all");
  const [sort, setSort] = useState<SortKey>("recent");
  const [layout, setLayout] = useState<Layout>(() => localStorage.getItem("autovia_favorites_layout") === "list" ? "list" : "grid");
  const [notes, setNotes] = useState<Record<string, string>>(loadNotes);
  const [undoFavorite, setUndoFavorite] = useState<Favorite | null>(null);
  const [inquiryVehicle, setInquiryVehicle] = useState<VehicleCard | null>(null);
  const [inquiryForm, setInquiryForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    privacy: false,
  });
  const undoTimer = useRef<number | undefined>(undefined);

  const favoritesQuery = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data } = await api.get<Favorite[]>("/favorites");
      return data;
    },
  });

  const favorites = favoritesQuery.data ?? [];

  const popularQuery = useQuery({
    queryKey: ["favorite-suggestions", "popular"],
    queryFn: async () => {
      const { data } = await api.get<Page<VehicleCard>>("/vehicles?featured=true&page_size=4");
      return data.items;
    },
    enabled: !favoritesQuery.isLoading && !favoritesQuery.isError && favorites.length === 0,
  });

  const recommendedQuery = useQuery({
    queryKey: ["favorite-suggestions", "recommended"],
    queryFn: async () => {
      const { data } = await api.get<Page<VehicleCard>>("/vehicles?sort=newest&page_size=4");
      return data.items;
    },
    enabled: !favoritesQuery.isLoading && !favoritesQuery.isError && favorites.length === 0,
  });

  const removeMutation = useMutation({
    mutationFn: async (favorite: Favorite) => {
      await api.delete(`/favorites/${favorite.vehicle.id}`);
      return favorite;
    },
    onSuccess: (favorite) => {
      setUndoFavorite(favorite);
      window.clearTimeout(undoTimer.current);
      undoTimer.current = window.setTimeout(() => setUndoFavorite(null), 5500);
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
      void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const restoreMutation = useMutation({
    mutationFn: async (vehicleId: string) => {
      await api.post("/favorites", { vehicle_id: vehicleId });
    },
    onSuccess: () => {
      setUndoFavorite(null);
      toast("Fahrzeug wieder zur Merkliste hinzugefügt.");
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
      void queryClient.invalidateQueries({ queryKey: ["vehicles"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const inquiryMutation = useMutation({
    mutationFn: async () => {
      if (!inquiryVehicle) return;
      await api.post(`/inquiries?vehicle_id=${inquiryVehicle.id}`, {
        name: inquiryForm.name,
        email: inquiryForm.email,
        phone: inquiryForm.phone || null,
        message: inquiryForm.message,
        privacy_accepted: inquiryForm.privacy,
      });
    },
    onSuccess: () => {
      toast("Ihre Anfrage wurde an den Händler übermittelt.");
      setInquiryVehicle(null);
      setInquiryForm((current) => ({ ...current, message: "", privacy: false }));
      void queryClient.invalidateQueries({ queryKey: ["inquiries"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  const selectedIds = useMemo(
    () => compare.ids.filter((id) => favorites.some((favorite) => favorite.vehicle.id === id)),
    [compare.ids, favorites],
  );

  useEffect(() => {
    document.body.classList.toggle("private-compare-active", selectedIds.length > 0);
    return () => document.body.classList.remove("private-compare-active");
  }, [selectedIds.length]);

  const brands = useMemo(() => {
    const unique = new Map<string, string>();
    favorites.forEach((favorite) => unique.set(favorite.vehicle.manufacturer.slug, favorite.vehicle.manufacturer.name));
    return [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1], "de-DE"));
  }, [favorites]);

  const visibleFavorites = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("de-DE");
    const result = favorites.filter((favorite) => {
      const vehicle = favorite.vehicle;
      const matchesTerm = !term || [
        vehicle.title,
        vehicle.variant ?? "",
        vehicle.manufacturer.name,
        vehicle.model.name,
        vehicle.dealer.name,
        vehicle.location_city,
      ].some((value) => value.toLocaleLowerCase("de-DE").includes(term));
      const matchesCondition = condition === "all" || vehicle.condition === condition;
      const matchesBrand = brand === "all" || vehicle.manufacturer.slug === brand;
      return matchesTerm && matchesCondition && matchesBrand;
    });

    return result.sort((a, b) => {
      switch (sort) {
        case "price_asc":
          return a.vehicle.price - b.vehicle.price;
        case "price_desc":
          return b.vehicle.price - a.vehicle.price;
        case "mileage":
          return a.vehicle.mileage_km - b.vehicle.mileage_km;
        case "year":
          return (b.vehicle.registration_year ?? 0) - (a.vehicle.registration_year ?? 0);
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [favorites, search, condition, brand, sort]);

  const availableCount = favorites.filter((favorite) => favorite.vehicle.status === "published").length;
  const averagePrice = favorites.length > 0
    ? Math.round(favorites.reduce((sum, favorite) => sum + favorite.vehicle.price, 0) / favorites.length)
    : 0;

  const setView = (next: Layout) => {
    setLayout(next);
    localStorage.setItem("autovia_favorites_layout", next);
  };

  const toggleCompare = (vehicleId: string) => {
    if (compare.has(vehicleId)) {
      compare.remove(vehicleId);
      toast("Aus dem Vergleich entfernt.");
      return;
    }
    const result = compare.add(vehicleId);
    if (!result.ok) {
      toast(result.reason ?? "Vergleich nicht möglich.", "error");
    } else {
      toast("Zum Fahrzeugvergleich hinzugefügt.");
    }
  };

  const openComparison = () => {
    if (selectedIds.length < 2) {
      toast("Wählen Sie mindestens zwei Fahrzeuge für den Vergleich.", "info");
      return;
    }
    navigate("/vergleich");
  };

  const shareList = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link zu Ihrer Merkliste kopiert.");
    } catch {
      toast("Der Link konnte nicht kopiert werden.", "error");
    }
  };

  const updateNote = (favoriteId: string, value: string) => {
    setNotes((current) => {
      const next = { ...current, [favoriteId]: value };
      localStorage.setItem(NOTES_KEY, JSON.stringify(next));
      return next;
    });
  };

  const openInquiry = (vehicle: VehicleCard) => {
    setInquiryForm({
      name: user?.full_name ?? "",
      email: user?.email ?? "",
      phone: user?.profile?.phone ?? "",
      message: "",
      privacy: false,
    });
    setInquiryVehicle(vehicle);
  };

  return (
    <div className={cn("private-shell", selectedIds.length > 0 && "has-selection")}>
      <PrivateHero
        eyebrow="— MEINE MERKLISTE"
        title="Ihre Favoriten."
        description={`${favorites.length} ${favorites.length === 1 ? "Fahrzeug" : "Fahrzeuge"} gemerkt`}
        actions={
          <>
            <button type="button" className="private-btn private-btn-ghost" onClick={shareList} disabled={favorites.length === 0}>
              <Share2 className="h-4 w-4" aria-hidden="true" /> Liste teilen
            </button>
            <button type="button" className="private-btn private-btn-primary" onClick={openComparison}>
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" /> Fahrzeuge vergleichen
            </button>
          </>
        }
      />

      <div className="container private-content">
        {favoritesQuery.isError ? (
          <EmptyState
            title="Merkliste nicht verfügbar"
            description={getApiError(favoritesQuery.error)}
            action={<Button onClick={() => void favoritesQuery.refetch()}>Erneut versuchen</Button>}
          />
        ) : favoritesQuery.isLoading ? (
          <div className="space-y-6">
            <div className="private-glass private-summary">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="space-y-3"><div className="private-skeleton-bar h-3 w-24" /><div className="private-skeleton-bar h-8 w-16" /></div>
              ))}
            </div>
            <div className="private-vehicle-grid">
              {Array.from({ length: 4 }, (_, index) => <PrivateVehicleSkeleton key={index} />)}
            </div>
          </div>
        ) : favorites.length === 0 ? (
          <div className="private-stack">
            <section className="private-card private-empty private-reveal">
              <span className="private-empty-icon"><Heart className="h-6 w-6" aria-hidden="true" /></span>
              <h2 className="private-empty-title">Noch keine Favoriten</h2>
              <p className="private-empty-text">Klicken Sie bei einem Fahrzeug auf das Herz, um es hier zu speichern und später wiederzufinden.</p>
              <Link to="/fahrzeuge" className="private-btn private-btn-primary">Fahrzeuge entdecken <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            </section>

            <section className="private-card private-reveal" style={{ "--reveal-delay": "80ms" } as CSSProperties}>
              <div className="private-section-head">
                <div>
                  <h2 className="private-section-title">Beliebte Fahrzeuge</h2>
                  <p className="private-section-note">Derzeit besonders gefragt auf AUTOVIA.</p>
                </div>
              </div>
              {popularQuery.isLoading ? (
                <div className="private-vehicle-strip">
                  {Array.from({ length: 4 }, (_, index) => <div key={index} className="private-skeleton h-[260px] w-[232px] shrink-0" />)}
                </div>
              ) : (popularQuery.data?.length ?? 0) > 0 ? (
                <div className="private-vehicle-strip">
                  {popularQuery.data!.map((vehicle, index) => <SuggestionCard key={vehicle.id} vehicle={vehicle} index={index} />)}
                </div>
              ) : (
                <p className="private-description !text-[13px]">Aktuell sind keine Empfehlungen verfügbar.</p>
              )}
            </section>

            <section className="private-card private-reveal" style={{ "--reveal-delay": "140ms" } as CSSProperties}>
              <div className="private-section-head">
                <div>
                  <h2 className="private-section-title">Das könnte Ihnen auch gefallen</h2>
                  <p className="private-section-note">Neu auf AUTOVIA – einen Blick lohnt sich.</p>
                </div>
              </div>
              {recommendedQuery.isLoading ? (
                <div className="private-vehicle-strip">
                  {Array.from({ length: 4 }, (_, index) => <div key={index} className="private-skeleton h-[260px] w-[232px] shrink-0" />)}
                </div>
              ) : (recommendedQuery.data?.length ?? 0) > 0 ? (
                <div className="private-vehicle-strip">
                  {recommendedQuery.data!.map((vehicle, index) => <SuggestionCard key={vehicle.id} vehicle={vehicle} index={index} />)}
                </div>
              ) : (
                <p className="private-description !text-[13px]">Aktuell sind keine Empfehlungen verfügbar.</p>
              )}
            </section>

            <section className="private-promo private-reveal" style={{ "--reveal-delay": "200ms" } as CSSProperties}>
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="min-w-0">
                  <p className="private-eyebrow">— AUTOVIA AI</p>
                  <h2 className="private-promo-title">Unsicher? Lassen Sie sich beraten.</h2>
                  <p className="private-promo-text">Unsere KI empfiehlt Ihnen Fahrzeuge aus echten Inseraten – passend zu Ihren Wünschen und Ihrem Budget.</p>
                </div>
                <Link to="/ai" className="private-btn private-btn-ghost">AUTOVIA AI fragen <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            </section>
          </div>
        ) : (
          <div className="private-stack">
            <section className="private-glass private-summary private-reveal">
              <div className="private-summary-stat">
                <p className="private-label">Fahrzeuge gemerkt</p>
                <p className="private-stat-value !mt-2 text-[28px]"><CountUpNumber value={favorites.length} /></p>
                <p className="private-stat-hint">Zuletzt gemerkt am {savedDate(favorites[0].created_at)}.</p>
              </div>
              <div className="private-summary-stat">
                <p className="private-label">Verfügbar</p>
                <p className="private-stat-value !mt-2 text-[28px]"><CountUpNumber value={availableCount} /></p>
                <p className="private-stat-hint">Der Rest ist reserviert oder verkauft.</p>
              </div>
              <div className="private-summary-stat">
                <p className="private-label">Ø Preis</p>
                <p className="private-stat-value !mt-2 text-[28px]">{formatPrice(averagePrice)}</p>
                <p className="private-stat-hint">Über alle gemerkten Fahrzeuge.</p>
              </div>
              <div className="private-summary-actions">
                <button type="button" className="private-btn private-btn-primary" onClick={openComparison}>
                  <GitCompareArrows className="h-4 w-4" aria-hidden="true" /> Fahrzeuge vergleichen
                </button>
                <button type="button" className="private-btn private-btn-ghost" onClick={() => void shareList()}>
                  <Share2 className="h-4 w-4" aria-hidden="true" /> Liste teilen
                </button>
              </div>
            </section>

            <div className="private-toolbar private-glass private-reveal" style={{ "--reveal-delay": "60ms" } as CSSProperties}>
              <div className="private-toolbar-group">
                <label className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-300" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Merkliste durchsuchen"
                    className="private-field private-search !pl-10"
                    aria-label="Merkliste durchsuchen"
                  />
                </label>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                  className="private-field min-w-[190px]"
                  aria-label="Sortierung"
                >
                  <option value="recent">Zuletzt hinzugefügt</option>
                  <option value="price_asc">Preis aufsteigend</option>
                  <option value="price_desc">Preis absteigend</option>
                  <option value="mileage">Kilometerstand</option>
                  <option value="year">Baujahr</option>
                </select>
              </div>
              <div className="private-view-toggle" role="group" aria-label="Ansicht">
                <button
                  type="button"
                  className={cn("private-view-button", layout === "grid" && "is-active")}
                  onClick={() => setView("grid")}
                  aria-label="Rasteransicht"
                  aria-pressed={layout === "grid"}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={cn("private-view-button", layout === "list" && "is-active")}
                  onClick={() => setView("list")}
                  aria-label="Listenansicht"
                  aria-pressed={layout === "list"}
                >
                  <List className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="private-chip-row private-reveal" style={{ "--reveal-delay": "100ms" } as CSSProperties}>
              <button type="button" className={cn("private-chip", condition === "all" && "is-active")} onClick={() => setCondition("all")} aria-pressed={condition === "all"}>Alle</button>
              <button type="button" className={cn("private-chip", condition === "new" && "is-active")} onClick={() => setCondition("new")} aria-pressed={condition === "new"}>Neuwagen</button>
              <button type="button" className={cn("private-chip", condition === "used" && "is-active")} onClick={() => setCondition("used")} aria-pressed={condition === "used"}>Gebrauchtwagen</button>
              <span className="mx-1 w-px self-stretch bg-[var(--private-border-strong)]" aria-hidden="true" />
              <button type="button" className={cn("private-chip", brand === "all" && "is-active")} onClick={() => setBrand("all")} aria-pressed={brand === "all"}>Alle Marken</button>
              {brands.map(([slug, name]) => (
                <button
                  key={slug}
                  type="button"
                  className={cn("private-chip", brand === slug && "is-active")}
                  onClick={() => setBrand(slug)}
                  aria-pressed={brand === slug}
                >
                  {name}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="text-[13px] text-[var(--private-soft)]">
                {visibleFavorites.length} {visibleFavorites.length === 1 ? "Fahrzeug" : "Fahrzeuge"} angezeigt
              </p>
              {(search || condition !== "all" || brand !== "all") && (
                <button
                  type="button"
                  className="private-link inline-flex items-center gap-1.5"
                  onClick={() => { setSearch(""); setCondition("all"); setBrand("all"); }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Filter zurücksetzen
                </button>
              )}
            </div>

            {visibleFavorites.length > 0 ? (
              <div className={cn("private-vehicle-grid", layout === "list" && "private-list-layout")}>
                {visibleFavorites.map((favorite, index) => (
                  <WishlistCard
                    key={favorite.id}
                    favorite={favorite}
                    index={index}
                    layout={layout}
                    selected={compare.has(favorite.vehicle.id)}
                    selectionDisabled={compare.isFull}
                    note={notes[favorite.id] ?? ""}
                    onToggleSelect={toggleCompare}
                    onRemove={(item) => void removeMutation.mutate(item)}
                    onNoteChange={updateNote}
                    onRequest={openInquiry}
                  />
                ))}
              </div>
            ) : (
              <div className="private-card private-empty">
                <span className="private-empty-icon"><Search className="h-6 w-6" aria-hidden="true" /></span>
                <h2 className="private-empty-title">Keine Treffer in der Merkliste</h2>
                <p className="private-empty-text">Passen Sie Suche oder Filter an, um Ihre gemerkten Fahrzeuge zu sehen.</p>
                <button
                  type="button"
                  className="private-btn private-btn-primary"
                  onClick={() => { setSearch(""); setCondition("all"); setBrand("all"); }}
                >
                  Filter zurücksetzen
                </button>
              </div>
            )}

            <section className="private-promo private-reveal">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="min-w-0">
                  <p className="private-eyebrow">— AUTOVIA AI</p>
                  <h2 className="private-promo-title">Unsicher? Lassen Sie sich beraten.</h2>
                  <p className="private-promo-text">Vergleichen Sie Ihre Favoriten oder fragen Sie unsere KI nach passenden Alternativen aus echten Inseraten.</p>
                </div>
                <Link to="/ai" className="private-btn private-btn-ghost">AUTOVIA AI fragen <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </div>
            </section>
          </div>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="private-floating-compare">
          <div className="container">
            <div className="private-floating-inner">
              <div className="flex min-w-0 items-center gap-3">
                <span className="private-stat-icon"><GitCompareArrows className="h-4 w-4" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <p>{selectedIds.length} ausgewählt · Jetzt vergleichen</p>
                  <p className="truncate text-[11px] text-[var(--private-soft)]">Es können bis zu drei Fahrzeuge verglichen werden.</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="private-btn private-btn-ghost !min-h-9 !px-3 !text-[12px]" onClick={compare.clear}>
                  Auswahl leeren
                </button>
                <button
                  type="button"
                  className="private-btn private-btn-primary !min-h-9 !px-3 !text-[12px]"
                  onClick={openComparison}
                  disabled={selectedIds.length < 2}
                >
                  Vergleich öffnen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {undoFavorite && (
        <div className="private-undo" role="status" aria-live="polite">
          <div className="private-undo-inner">
            <span className="private-stat-icon"><BookmarkCheck className="h-4 w-4" aria-hidden="true" /></span>
            <p className="min-w-0 flex-1">
              <strong className="block truncate text-[13px]">{undoFavorite.vehicle.title}</strong>
              <span className="text-[11px] text-[var(--private-soft)]">Entfernt · Rückgängig</span>
            </p>
            <button
              type="button"
              className="private-btn private-btn-ghost !min-h-9 !px-3 !text-[12px]"
              onClick={() => void restoreMutation.mutate(undoFavorite.vehicle.id)}
              disabled={restoreMutation.isPending}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Rückgängig
            </button>
            <button
              type="button"
              className="private-icon-button !h-9 !w-9"
              onClick={() => setUndoFavorite(null)}
              aria-label="Hinweis schließen"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <Modal
        open={inquiryVehicle !== null}
        onClose={() => setInquiryVehicle(null)}
        title="Händler anfragen"
        description={inquiryVehicle ? `Ihre Anfrage zu ${inquiryVehicle.title} geht direkt an ${inquiryVehicle.dealer.name}.` : undefined}
        className="private-modal"
      >
        <form
          className="private-form space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            inquiryMutation.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={inquiryForm.name} onChange={(event) => setInquiryForm({ ...inquiryForm, name: event.target.value })} required />
            <Input label="E-Mail" type="email" value={inquiryForm.email} onChange={(event) => setInquiryForm({ ...inquiryForm, email: event.target.value })} required />
          </div>
          <Input label="Telefon (optional)" value={inquiryForm.phone} onChange={(event) => setInquiryForm({ ...inquiryForm, phone: event.target.value })} />
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium">Nachricht</span>
            <textarea
              rows={4}
              value={inquiryForm.message}
              onChange={(event) => setInquiryForm({ ...inquiryForm, message: event.target.value })}
              placeholder="Ich interessiere mich für dieses Fahrzeug …"
              className="w-full rounded-md border px-3.5 py-3 text-sm outline-none"
              minLength={10}
              required
            />
          </label>
          <label className="flex items-start gap-2.5 text-[13px]">
            <input
              type="checkbox"
              checked={inquiryForm.privacy}
              onChange={(event) => setInquiryForm({ ...inquiryForm, privacy: event.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#6685ab]"
              required
            />
            Ich stimme der Verarbeitung meiner Daten zur Bearbeitung der Anfrage zu.
          </label>
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" className="private-btn private-btn-ghost" onClick={() => setInquiryVehicle(null)}>Abbrechen</button>
            <button
              type="submit"
              className="private-btn private-btn-primary"
              disabled={inquiryMutation.isPending || inquiryForm.message.length < 10 || !inquiryForm.privacy}
            >
              {inquiryMutation.isPending ? "Senden …" : "Anfrage senden"}
              <Check className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
