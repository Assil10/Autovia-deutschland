import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, Calendar, Check, ChevronRight, Fuel, Gauge,
  MapPin, Phone, Settings2, Share2, ShieldCheck, User, Zap, Flag,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FinancingCalculator } from "@/components/financing/FinancingCalculator";
import { ImageGallery } from "@/components/vehicles/ImageGallery";
import { CompareButton } from "@/components/vehicles/CompareButton";
import { FavoriteButton } from "@/components/vehicles/FavoriteButton";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { Inquiry, VehicleCard as VehicleCardType, VehicleDetail as VehicleDetailType } from "@/lib/types";
import {
  conditionLabel, consumptionLabel, formatDate, formatKm, formatNumber, formatPower, formatPrice, statusLabel,
} from "@/lib/utils";

export function VehicleDetailPage() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: user?.full_name ?? "",
    email: user?.email ?? "",
    phone: user?.profile?.phone ?? "",
    message: "",
    privacy: true,
  });
  const [reportReason, setReportReason] = useState("Falsche Fahrzeugangaben");
  const [reportDetails, setReportDetails] = useState("");

  useEffect(() => {
    setForm((current) => ({
      ...current,
      name: user?.full_name ?? current.name,
      email: user?.email ?? current.email,
      phone: user?.profile?.phone ?? current.phone,
    }));
  }, [user]);

  const vehicleQuery = useQuery({
    queryKey: ["vehicle", vehicleId],
    queryFn: async () => {
      const { data } = await api.get<VehicleDetailType>(`/vehicles/${vehicleId}`);
      return data;
    },
    enabled: Boolean(vehicleId),
  });

  const similarQuery = useQuery({
    queryKey: ["vehicle-similar", vehicleId],
    queryFn: async () => {
      const { data } = await api.get<{ items: VehicleCardType[] }>(`/vehicles/${vehicleId}/similar`);
      return data.items;
    },
    enabled: Boolean(vehicleId) && Boolean(vehicleQuery.data),
  });

  useEffect(() => {
    if (!vehicleId || !vehicleQuery.data) return;
    api.post(`/vehicles/${vehicleId}/view`).catch(() => undefined);
  }, [vehicleId, vehicleQuery.data?.id]);

  const inquiryMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<Inquiry>(`/inquiries?vehicle_id=${vehicleId}`, {
        name: form.name,
        email: form.email,
        phone: form.phone || null,
        message: form.message,
        privacy_accepted: form.privacy,
      });
      return data;
    },
    onSuccess: () => {
      toast("Ihre Anfrage wurde an den Händler übermittelt.");
      setInquiryOpen(false);
      setForm((current) => ({ ...current, message: "" }));
      queryClient.invalidateQueries({ queryKey: ["inquiries"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/vehicles/${vehicleId}/report`, {
        vehicle_id: vehicleId,
        reason: reportReason,
        details: reportDetails || null,
      });
    },
    onSuccess: () => {
      toast("Danke. Ihre Meldung wird geprüft.");
      setReportOpen(false);
      setReportDetails("");
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const vehicle = vehicleQuery.data;

  if (vehicleQuery.isLoading) {
    return (
      <div className="container py-12">
        <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
          <div className="h-[480px] animate-pulse-soft rounded-lg bg-silver-300/60" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse-soft rounded bg-silver-300/60" />
            <div className="h-5 w-1/3 animate-pulse-soft rounded bg-silver-300/60" />
            <div className="h-64 animate-pulse-soft rounded-lg bg-silver-300/60" />
          </div>
        </div>
      </div>
    );
  }

  if (vehicleQuery.isError || !vehicle) {
    return (
      <div className="container py-16">
        <EmptyState
          title="Fahrzeug nicht gefunden"
          description={getApiError(vehicleQuery.error, "Dieses Inserat ist nicht mehr verfügbar.")}
          action={<Button onClick={() => navigate("/fahrzeuge")}>Zurück zur Fahrzeugsuche</Button>}
        />
      </div>
    );
  }

  const specs = [
    { icon: Gauge, label: "Laufleistung", value: formatKm(vehicle.mileage_km) },
    { icon: Calendar, label: "Erstzulassung", value: vehicle.first_registration ? formatDate(vehicle.first_registration) : "–" },
    { icon: Fuel, label: "Kraftstoff", value: vehicle.fuel_type },
    { icon: Settings2, label: "Getriebe", value: vehicle.transmission },
    { icon: Zap, label: "Leistung", value: formatPower(vehicle.power_ps, vehicle.power_kw) },
    { icon: User, label: "Sitze", value: String(vehicle.seats) },
  ];

  return (
    <div className="container py-8 sm:py-10">
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-silver-600" aria-label="Brotkrumennavigation">
        <Link to="/" className="hover:text-navy-900">Startseite</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to="/fahrzeuge" className="hover:text-navy-900">Fahrzeuge</Link>
        <ChevronRight className="h-3 w-3" />
        <Link to={`/fahrzeuge?manufacturer=${vehicle.manufacturer.slug}`} className="hover:text-navy-900">{vehicle.manufacturer.name}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="truncate font-medium text-navy-800">{vehicle.title}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone={vehicle.condition === "new" ? "dark" : "neutral"}>{conditionLabel(vehicle.condition)}</Badge>
            {vehicle.is_featured && <Badge tone="steel">Empfohlen</Badge>}
            {vehicle.is_illustrative && <Badge tone="outline">Symbolbilder</Badge>}
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-navy-900 sm:text-3xl">
            {vehicle.title}
          </h1>
          <p className="mt-1 text-sm text-silver-600">{vehicle.variant} · {vehicle.registration_year ?? "–"} · {formatKm(vehicle.mileage_km)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="light" size="sm" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4" /> Zurück</Button>
          <Button
            variant="light"
            size="sm"
            onClick={() => {
              const url = window.location.href;
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(url).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                });
              } else {
                toast("Link kopieren ist in diesem Browser nicht verfügbar.", "info");
              }
            }}
          >
            <Share2 className="h-4 w-4" /> {copied ? "Kopiert" : "Teilen"}
          </Button>
          <FavoriteButton vehicleId={vehicle.id} initialFavorite={vehicle.is_favorite} />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 space-y-8">
          <ImageGallery images={vehicle.images} title={vehicle.title} />

          <section className="surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-navy-900">Fahrzeugdaten</h2>
            <div className="mt-5 grid gap-px overflow-hidden rounded-md border border-silver-300 bg-silver-300 sm:grid-cols-2 lg:grid-cols-3">
              {specs.map((spec) => (
                <div key={spec.label} className="bg-white p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-silver-600">
                    <spec.icon className="h-3.5 w-3.5 text-steel" /> {spec.label}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-navy-900">{spec.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 border-t border-silver-300 pt-4 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-3"><span className="text-silver-600">Karosserie</span><span className="font-medium">{vehicle.body_type}</span></div>
              <div className="flex justify-between gap-3"><span className="text-silver-600">Türen</span><span className="font-medium">{vehicle.doors}</span></div>
              <div className="flex justify-between gap-3"><span className="text-silver-600">Farbe</span><span className="font-medium">{vehicle.color ?? "–"}</span></div>
              <div className="flex justify-between gap-3"><span className="text-silver-600">Verbrauch</span><span className="font-medium">{consumptionLabel(vehicle.fuel_type, vehicle.fuel_consumption_l)}</span></div>
              <div className="flex justify-between gap-3"><span className="text-silver-600">CO₂-Emission</span><span className="font-medium">{vehicle.co2_emissions_g ? `${vehicle.co2_emissions_g} g/km` : "–"}</span></div>
              <div className="flex justify-between gap-3"><span className="text-silver-600">Hubraum</span><span className="font-medium">{vehicle.engine_displacement_cc ? `${formatNumber(vehicle.engine_displacement_cc)} cm³` : "–"}</span></div>
            </div>
          </section>

          {vehicle.description && (
            <section className="surface p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-navy-900">Beschreibung</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-silver-600">{vehicle.description}</p>
            </section>
          )}

          {vehicle.features.length > 0 && (
            <section className="surface p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-navy-900">Ausstattung</h2>
              <div className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {vehicle.features.map((feature) => (
                  <div key={feature.id} className="flex items-center gap-2 text-sm text-navy-800">
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                    {feature.name}
                  </div>
                ))}
              </div>
            </section>
          )}

          <FinancingCalculator initialPrice={vehicle.price} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="surface overflow-hidden">
            <div className="border-b border-silver-300 bg-navy-900 px-5 py-4 text-white">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-steel-300">Fahrzeugpreis</p>
              <p className="mt-1 font-display text-3xl font-semibold tracking-tight">{formatPrice(vehicle.price)}</p>
              <p className="text-[11px] text-silver-500">inkl. MwSt. · {vehicle.dealer.city}</p>
            </div>
            <div className="space-y-3 p-5">
              <Button className="w-full" size="lg" onClick={() => setInquiryOpen(true)}>
                Anfrage senden
              </Button>
              {vehicle.dealer.phone ? (
                <a
                  href={`tel:${vehicle.dealer.phone}`}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-silver-500/60 text-sm font-medium text-navy-900 transition hover:border-navy-900/30 hover:bg-silver-200"
                >
                  <Phone className="h-4 w-4" /> Händler anrufen
                </a>
              ) : (
                <Link
                  to={`/haendler/${vehicle.dealer.slug}`}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-silver-500/60 text-sm font-medium text-navy-900 transition hover:border-navy-900/30 hover:bg-silver-200"
                >
                  <Phone className="h-4 w-4" /> Kontakt zum Händler
                </Link>
              )}
              <CompareButton vehicleId={vehicle.id} label className="w-full" />
              <div className="flex items-start gap-2 rounded-md bg-silver-200/60 p-3 text-[11px] leading-relaxed text-silver-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-steel" />
                Ihre Anfrage geht ausschließlich an den verifizierten Händler dieses Inserats.
              </div>
            </div>
          </div>

          <div className="surface p-5">
            <p className="label-caps">Anbieter</p>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-12 w-20 items-center justify-center overflow-hidden rounded-sm bg-navy-900 p-2">
                {vehicle.dealer.logo_url ? (
                  <img src={vehicle.dealer.logo_url} alt={vehicle.dealer.name} className="max-h-8 max-w-full object-contain" />
                ) : (
                  <span className="text-[11px] font-bold text-white">{vehicle.dealer.name}</span>
                )}
              </div>
              <div className="min-w-0">
                <Link to={`/haendler/${vehicle.dealer.slug}`} className="truncate text-sm font-semibold text-navy-900 hover:text-steel-700">
                  {vehicle.dealer.name}
                </Link>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-silver-600">
                  <MapPin className="h-3 w-3 text-steel" /> {vehicle.dealer.postal_code} {vehicle.dealer.city}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-silver-300 pt-3 text-[11px]">
              <Badge tone="success"><ShieldCheck className="h-3 w-3" /> Verifiziert</Badge>
              <span className="text-silver-600">{vehicle.dealer.verification_status === "approved" ? "Geprüfter Händler" : "Prüfung läuft"}</span>
            </div>
            <Link to={`/haendler/${vehicle.dealer.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-steel-700 hover:text-navy-900">
              Alle Fahrzeuge dieses Händlers <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="surface p-5">
            <p className="label-caps">Inserat</p>
            <div className="mt-3 space-y-2 text-xs text-silver-600">
              <p className="flex items-center justify-between gap-3"><span>Veröffentlicht</span><span className="font-medium text-navy-800">{formatDate(vehicle.published_at ?? vehicle.created_at)}</span></p>
              <p className="flex items-center justify-between gap-3"><span>Aufrufe</span><span className="font-medium text-navy-800">{formatNumber(vehicle.views_count)}</span></p>
              <p className="flex items-center justify-between gap-3"><span>Status</span><span className="font-medium text-navy-800">{statusLabel(vehicle.status)}</span></p>
            </div>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-silver-600 transition hover:text-red-600"
            >
              <Flag className="h-3.5 w-3.5" /> Inserat melden
            </button>
          </div>
        </aside>
      </div>

      {similarQuery.data && similarQuery.data.length > 0 && (
        <section className="mt-16 border-t border-silver-300 pt-10">
          <h2 className="font-display text-xl font-semibold text-navy-900">Ähnliche Fahrzeuge</h2>
          <p className="mt-1 text-sm text-silver-600">Vergleichbare Inserate aus unserem Bestand.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {similarQuery.data.slice(0, 4).map((item) => (
              <VehicleCard key={item.id} vehicle={item} />
            ))}
          </div>
        </section>
      )}

      <Modal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title="Anfrage zum Fahrzeug"
        description={`${vehicle.title} · ${formatPrice(vehicle.price)}`}
      >
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            inquiryMutation.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <Input label="E-Mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <Input label="Telefon (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Textarea
            label="Ihre Nachricht"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Ich interessiere mich für dieses Fahrzeug und hätte folgende Fragen …"
            required
            minLength={10}
          />
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-silver-600">
            <input
              type="checkbox"
              checked={form.privacy}
              onChange={(e) => setForm({ ...form, privacy: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-steel"
            />
            Ich stimme der Verarbeitung meiner Daten zur Bearbeitung der Anfrage zu.
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="light" onClick={() => setInquiryOpen(false)}>Abbrechen</Button>
            <Button type="submit" disabled={inquiryMutation.isPending || form.message.length < 10 || !form.privacy}>
              {inquiryMutation.isPending ? "Senden …" : "Anfrage senden"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Inserat melden" description="Helfen Sie uns, die Qualität unseres Marktplatzes zu sichern.">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            reportMutation.mutate();
          }}
        >
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-navy-800">Grund</span>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 text-sm focus:border-steel focus:outline-none"
            >
              {["Falsche Fahrzeugangaben", "Unzutreffender Preis", "Irreführende Bilder", "Verdacht auf Betrug", "Sonstiges"].map((reason) => (
                <option key={reason}>{reason}</option>
              ))}
            </select>
          </label>
          <Textarea label="Weitere Details (optional)" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="light" onClick={() => setReportOpen(false)}>Abbrechen</Button>
            <Button type="submit" variant="danger" disabled={reportMutation.isPending}>Meldung senden</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
