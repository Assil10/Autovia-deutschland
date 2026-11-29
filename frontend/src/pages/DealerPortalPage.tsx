import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight, BadgeCheck, CarFront, CheckCircle2, Eye, FileCheck2, ImagePlus, LayoutDashboard,
  MessageSquare, Pencil, Plus, Search, Send, Settings2, Trash2, Upload, X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type {
  Dealer, DealerDashboard, Manufacturer, ModelBrief, PortalVehicle, VehicleDetail,
} from "@/lib/types";
import { cn, formatDate, formatNumber, formatPrice, statusLabel, statusTone } from "@/lib/utils";

type Tab = "overview" | "vehicles" | "inquiries" | "profile";
type InquiryRow = {
  id: string; name: string; email: string; phone: string | null; message: string;
  status: string; created_at: string; vehicle_id: string; vehicle_title: string | null;
  vehicle_price: number | null; vehicle_image: string | null;
};
type PageResult<T> = { items: T[]; total: number; page: number; pages: number };

interface VehicleForm {
  manufacturer_id: string; model_id: string; title: string; variant: string;
  condition: "new" | "used"; price: string; mileage_km: string; first_registration: string;
  fuel_type: string; transmission: string; body_type: string; power_ps: string;
  power_kw: string; color: string; description: string; location_city: string;
  location_postal_code: string; status: "draft" | "published";
}

const emptyVehicle: VehicleForm = {
  manufacturer_id: "", model_id: "", title: "", variant: "", condition: "used",
  price: "", mileage_km: "", first_registration: "", fuel_type: "Benzin",
  transmission: "Automatik", body_type: "Limousine", power_ps: "", power_kw: "",
  color: "", description: "", location_city: "", location_postal_code: "",
  status: "draft",
};

export function DealerPortalPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("overview");
  const [statusFilter, setStatusFilter] = useState("");
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<VehicleForm>(emptyVehicle);
  const [imageVehicle, setImageVehicle] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [documentType, setDocumentType] = useState("Handelsregisterauszug");
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  const dashboardQuery = useQuery({
    queryKey: ["dealer-dashboard"],
    queryFn: async () => {
      const { data } = await api.get<DealerDashboard>("/dealer/dashboard");
      return data;
    },
  });

  const vehiclesQuery = useQuery({
    queryKey: ["dealer-vehicles", statusFilter, vehicleQuery, page],
    queryFn: async () => {
      const { data } = await api.get<PageResult<PortalVehicle>>("/dealer/vehicles", {
        params: { status: statusFilter || undefined, q: vehicleQuery || undefined, page, page_size: 20 },
      });
      return data;
    },
    enabled: tab === "vehicles",
  });

  const inquiriesQuery = useQuery({
    queryKey: ["dealer-inquiries", page],
    queryFn: async () => {
      const { data } = await api.get<PageResult<InquiryRow>>("/dealer/inquiries", {
        params: { page, page_size: 20 },
      });
      return data;
    },
    enabled: tab === "inquiries",
  });

  const profileQuery = useQuery({
    queryKey: ["dealer-profile"],
    queryFn: async () => {
      const { data } = await api.get<Dealer>("/dealer/profile");
      return data;
    },
    enabled: tab === "profile",
  });

  const manufacturersQuery = useQuery({
    queryKey: ["manufacturers"],
    queryFn: async () => {
      const { data } = await api.get<Manufacturer[]>("/manufacturers");
      return data;
    },
  });

  const modelsQuery = useQuery({
    queryKey: ["models"],
    queryFn: async () => {
      const { data } = await api.get<Array<ModelBrief & { manufacturer: { id: string } }>>("/models");
      return data;
    },
  });

  const documentsQuery = useQuery({
    queryKey: ["dealer-documents"],
    queryFn: async () => {
      const { data } = await api.get<Array<{ id: string; document_type: string; file_url: string; status: string; created_at: string }>>("/dealer/documents");
      return data;
    },
    enabled: tab === "profile",
  });

  const editQuery = useQuery({
    queryKey: ["dealer-vehicle-edit", editing],
    queryFn: async () => {
      const { data } = await api.get<VehicleDetail>(`/dealer/vehicles/${editing}`);
      return data;
    },
    enabled: Boolean(editing),
  });

  const imageVehicleQuery = useQuery({
    queryKey: ["dealer-vehicle-images", imageVehicle],
    queryFn: async () => {
      const { data } = await api.get<VehicleDetail>(`/dealer/vehicles/${imageVehicle}`);
      return data;
    },
    enabled: Boolean(imageVehicle),
  });

  useEffect(() => {
    if (!editQuery.data) return;
    const vehicle = editQuery.data;
    setForm({
      manufacturer_id: vehicle.manufacturer.id,
      model_id: vehicle.model.id,
      title: vehicle.title,
      variant: vehicle.variant ?? "",
      condition: vehicle.condition as "new" | "used",
      price: String(vehicle.price),
      mileage_km: String(vehicle.mileage_km),
      first_registration: vehicle.first_registration ?? "",
      fuel_type: vehicle.fuel_type,
      transmission: vehicle.transmission,
      body_type: vehicle.body_type,
      power_ps: String(vehicle.power_ps),
      power_kw: String(vehicle.power_kw),
      color: vehicle.color ?? "",
      description: vehicle.description ?? "",
      location_city: vehicle.location_city,
      location_postal_code: vehicle.location_postal_code,
      status: vehicle.status === "published" ? "published" : "draft",
    });
    setFormOpen(true);
  }, [editQuery.data]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["dealer-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["dealer-vehicles"] });
    queryClient.invalidateQueries({ queryKey: ["dealer-inquiries"] });
    queryClient.invalidateQueries({ queryKey: ["dealer-profile"] });
    queryClient.invalidateQueries({ queryKey: ["dealer-documents"] });
  };

  const saveVehicle = useMutation({
    mutationFn: async () => {
      const payload = {
        manufacturer_id: form.manufacturer_id,
        model_id: form.model_id,
        title: form.title,
        variant: form.variant || null,
        condition: form.condition,
        price: Number(form.price),
        mileage_km: Number(form.mileage_km),
        first_registration: form.first_registration || null,
        fuel_type: form.fuel_type,
        transmission: form.transmission,
        body_type: form.body_type,
        power_ps: Number(form.power_ps),
        power_kw: Number(form.power_kw) || null,
        color: form.color || null,
        description: form.description || null,
        location_city: form.location_city,
        location_postal_code: form.location_postal_code,
        status: form.status,
      };
      if (editing) await api.patch(`/dealer/vehicles/${editing}`, payload);
      else await api.post("/dealer/vehicles", payload);
    },
    onSuccess: () => {
      toast(editing ? "Inserat aktualisiert." : "Inserat erstellt.");
      setFormOpen(false);
      setEditing(null);
      setForm(emptyVehicle);
      invalidateAll();
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.post(`/dealer/vehicles/${id}/status`, null, { params: { status } });
    },
    onSuccess: () => { toast("Status aktualisiert."); invalidateAll(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const archiveVehicle = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/dealer/vehicles/${id}`); },
    onSuccess: () => { toast("Inserat archiviert."); invalidateAll(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const uploadImages = useMutation({
    mutationFn: async () => {
      const data = new FormData();
      files.forEach((file) => data.append("files", file));
      await api.post(`/dealer/vehicles/${imageVehicle}/images`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    },
    onSuccess: () => {
      toast("Bilder hochgeladen.");
      setFiles([]);
      queryClient.invalidateQueries({ queryKey: ["dealer-vehicle-images", imageVehicle] });
      invalidateAll();
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const setPrimary = useMutation({
    mutationFn: async ({ vehicleId, imageId }: { vehicleId: string; imageId: string }) => {
      await api.post(`/dealer/vehicles/${vehicleId}/images/${imageId}/primary`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dealer-vehicle-images", imageVehicle] });
      invalidateAll();
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const deleteImage = useMutation({
    mutationFn: async ({ vehicleId, imageId }: { vehicleId: string; imageId: string }) => {
      await api.delete(`/dealer/vehicles/${vehicleId}/images/${imageId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dealer-vehicle-images", imageVehicle] });
      invalidateAll();
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const updateInquiry = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      await api.patch(`/dealer/inquiries/${id}`, { status });
    },
    onSuccess: () => { toast("Anfragestatus aktualisiert."); queryClient.invalidateQueries({ queryKey: ["dealer-inquiries"] }); invalidateAll(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const requestVerification = useMutation({
    mutationFn: async () => { await api.post("/dealer/request-verification"); },
    onSuccess: () => { toast("Verifizierung beantragt."); invalidateAll(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const uploadDocument = useMutation({
    mutationFn: async () => {
      if (!documentFile) return;
      const data = new FormData();
      data.append("file", documentFile);
      await api.post("/dealer/documents", data, {
        params: { document_type: documentType },
        headers: { "Content-Type": "multipart/form-data" },
      });
    },
    onSuccess: () => { toast("Dokument hochgeladen."); setDocumentFile(null); queryClient.invalidateQueries({ queryKey: ["dealer-documents"] }); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const stats = dashboardQuery.data?.stats;
  const profile = profileQuery.data ?? dashboardQuery.data?.dealer;
  const models = (modelsQuery.data ?? []).filter((model) => model.manufacturer.id === form.manufacturer_id);

  const tabs: Array<{ key: Tab; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { key: "overview", label: "Übersicht", icon: LayoutDashboard },
    { key: "vehicles", label: "Inserate", icon: CarFront, badge: stats?.total },
    { key: "inquiries", label: "Anfragen", icon: MessageSquare, badge: stats?.inquiries_new },
    { key: "profile", label: "Händlerprofil", icon: Settings2 },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Händlerportal"
        title={profile?.name ?? "Ihr Autohaus"}
        description="Verwalten Sie Inserate, Bilder und Kundenanfragen an einem Ort."
      />
      <div className="container grid gap-8 py-10 lg:grid-cols-[250px_1fr]">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-navy-900 text-steel-300"><CarFront className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-navy-900">{profile?.name ?? "Händler"}</p>
                <p className="text-xs text-silver-600">Händlerkonto</p>
              </div>
            </div>
            <div className="mt-4">
              {profile?.verification_status === "approved" ? (
                <Badge tone="success"><BadgeCheck className="h-3 w-3" /> Verifiziert</Badge>
              ) : profile?.verification_status === "pending" ? (
                <Badge tone="warning">Verifizierung in Prüfung</Badge>
              ) : (
                <Badge tone="danger">Nicht freigegeben</Badge>
              )}
            </div>
          </div>
          <nav className="surface space-y-1 p-1.5" aria-label="Händlerportal Navigation">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => { setTab(item.key); setPage(1); }}
                className={cn(
                  "flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition",
                  tab === item.key ? "bg-navy-900 text-white" : "text-navy-800 hover:bg-silver-200",
                )}
              >
                <span className="flex items-center gap-2.5"><item.icon className="h-4 w-4" /> {item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", tab === item.key ? "bg-white/20" : "bg-steel/15 text-steel-700")}>{item.badge}</span>
                )}
              </button>
            ))}
          </nav>
          {profile?.slug && (
            <Link to={`/haendler/${profile.slug}`} className="surface flex items-center justify-between px-4 py-3 text-xs font-medium text-steel-700 transition hover:border-steel/40">
              Öffentliches Händlerprofil <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </aside>

        <div className="min-w-0">
          {tab === "overview" && (
            <div className="space-y-6">
              {profile?.verification_status !== "approved" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
                  <p className="text-sm font-semibold text-amber-900">Verifizierung ausstehend</p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-800">Sie können Inserate als Entwurf anlegen. Veröffentlichen ist erst nach Freigabe durch unser Team möglich.</p>
                  <Button size="sm" className="mt-3" variant="dark" onClick={() => requestVerification.mutate()} disabled={requestVerification.isPending}>
                    Verifizierung anfragen
                  </Button>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: "Veröffentlicht", value: stats?.published ?? "–", icon: CheckCircle2 },
                  { label: "Entwürfe", value: stats?.draft ?? "–", icon: Pencil },
                  { label: "Aufrufe gesamt", value: stats?.views ? formatNumber(stats.views) : "–", icon: Eye },
                  { label: "Neue Anfragen", value: stats?.inquiries_new ?? "–", icon: MessageSquare },
                ].map((card) => (
                  <div key={card.label} className="surface p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-silver-600">{card.label}</span>
                      <card.icon className="h-4 w-4 text-steel" />
                    </div>
                    <p className="mt-2 font-display text-2xl font-semibold text-navy-900">{card.value}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <div className="surface overflow-hidden">
                  <div className="flex items-center justify-between border-b border-silver-300 px-5 py-4">
                    <h2 className="font-display text-base font-semibold text-navy-900">Letzte Inserate</h2>
                    <button type="button" onClick={() => setTab("vehicles")} className="text-xs font-medium text-steel-700">Alle ansehen</button>
                  </div>
                  <div className="divide-y divide-silver-300">
                    {(dashboardQuery.data?.recent_vehicles ?? []).map((vehicle) => (
                      <div key={vehicle.id} className="flex items-center gap-3 px-5 py-3">
                        <VehicleImage src={vehicle.primary_image} alt={vehicle.title} className="h-12 w-16 shrink-0 rounded-sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-navy-900">{vehicle.title}</p>
                          <p className="text-xs text-silver-600">{formatPrice(vehicle.price)} · {formatKmShort(vehicle.mileage_km)}</p>
                        </div>
                        <span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(vehicle.status))}>{statusLabel(vehicle.status)}</span>
                      </div>
                    ))}
                    {dashboardQuery.data?.recent_vehicles.length === 0 && <p className="px-5 py-8 text-center text-sm text-silver-600">Noch keine Inserate vorhanden.</p>}
                  </div>
                </div>
                <div className="surface overflow-hidden">
                  <div className="flex items-center justify-between border-b border-silver-300 px-5 py-4">
                    <h2 className="font-display text-base font-semibold text-navy-900">Neueste Anfragen</h2>
                    <button type="button" onClick={() => setTab("inquiries")} className="text-xs font-medium text-steel-700">Alle ansehen</button>
                  </div>
                  <div className="divide-y divide-silver-300">
                    {(dashboardQuery.data?.recent_inquiries ?? []).map((inquiry) => (
                      <div key={inquiry.id} className="px-5 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium text-navy-900">{inquiry.name}</p>
                          <span className="text-[10px] text-silver-600">{formatDate(inquiry.created_at)}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-silver-600">{inquiry.vehicle_title ?? "Allgemeine Anfrage"}</p>
                        <p className="mt-1 line-clamp-1 text-xs text-silver-600">{inquiry.message}</p>
                      </div>
                    ))}
                    {dashboardQuery.data?.recent_inquiries.length === 0 && <p className="px-5 py-8 text-center text-sm text-silver-600">Noch keine Anfragen erhalten.</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "vehicles" && (
            <div className="surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-silver-300 p-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-navy-900">Ihre Inserate</h2>
                  <p className="mt-1 text-xs text-silver-600">{vehiclesQuery.data?.total ?? 0} Fahrzeuge im Bestand</p>
                </div>
                <Button onClick={() => { setEditing(null); setForm(emptyVehicle); setFormOpen(true); }}>
                  <Plus className="h-4 w-4" /> Neues Inserat
                </Button>
              </div>
              <div className="flex flex-wrap gap-3 border-b border-silver-300 bg-light/60 px-5 py-3">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-600" />
                  <input value={vehicleQuery} onChange={(e) => { setVehicleQuery(e.target.value); setPage(1); }} placeholder="Inserat suchen" className="h-9 w-full rounded-md border border-silver-500/60 bg-white pl-9 pr-3 text-sm focus:border-steel focus:outline-none" />
                </div>
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-silver-500/60 bg-white px-3 text-sm focus:border-steel focus:outline-none">
                  <option value="">Alle Status</option>
                  {["draft", "published", "reserved", "sold", "archived"].map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                </select>
              </div>
              {vehiclesQuery.isLoading ? (
                <div className="space-y-2 p-5">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-16 animate-pulse-soft rounded bg-silver-300/50" />)}</div>
              ) : vehiclesQuery.data?.items.length ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="table-shell">
                      <thead>
                        <tr><th>Fahrzeug</th><th>Preis</th><th>Status</th><th>Aufrufe</th><th className="text-right">Aktionen</th></tr>
                      </thead>
                      <tbody>
                        {vehiclesQuery.data.items.map((vehicle) => (
                          <tr key={vehicle.id}>
                            <td>
                              <div className="flex items-center gap-3">
                                <VehicleImage src={vehicle.primary_image} alt={vehicle.title} className="h-12 w-16 shrink-0 rounded-sm" />
                                <div className="min-w-0">
                                  <p className="truncate font-medium text-navy-900">{vehicle.title}</p>
                                  <p className="text-xs text-silver-600">{vehicle.manufacturer} {vehicle.model} · {formatKmShort(vehicle.mileage_km)}</p>
                                </div>
                              </div>
                            </td>
                            <td className="whitespace-nowrap font-medium">{formatPrice(vehicle.price)}</td>
                            <td><span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(vehicle.status))}>{statusLabel(vehicle.status)}</span></td>
                            <td className="whitespace-nowrap">{formatNumber(vehicle.views_count)}</td>
                            <td>
                              <div className="flex items-center justify-end gap-1">
                                <button type="button" onClick={() => setImageVehicle(vehicle.id)} className="rounded-md p-2 text-silver-600 transition hover:bg-silver-200 hover:text-navy-900" title="Bilder verwalten" aria-label="Bilder verwalten"><ImagePlus className="h-4 w-4" /></button>
                                <button type="button" onClick={() => { setEditing(vehicle.id); editQuery.refetch(); }} className="rounded-md p-2 text-silver-600 transition hover:bg-silver-200 hover:text-navy-900" title="Bearbeiten" aria-label="Bearbeiten"><Pencil className="h-4 w-4" /></button>
                                {vehicle.status !== "published" && (
                                  <button type="button" onClick={() => setStatus.mutate({ id: vehicle.id, status: "published" })} className="rounded-md p-2 text-emerald-600 transition hover:bg-emerald-50" title="Veröffentlichen" aria-label="Veröffentlichen"><Send className="h-4 w-4" /></button>
                                )}
                                {vehicle.status === "published" && (
                                  <button type="button" onClick={() => setStatus.mutate({ id: vehicle.id, status: "reserved" })} className="rounded-md p-2 text-steel-700 transition hover:bg-steel/10" title="Reservieren" aria-label="Reservieren"><CheckCircle2 className="h-4 w-4" /></button>
                                )}
                                <button type="button" onClick={() => { if (window.confirm(`Inserat „${vehicle.title}“ wirklich archivieren?`)) archiveVehicle.mutate(vehicle.id); }} className="rounded-md p-2 text-silver-600 transition hover:bg-red-50 hover:text-red-600" title="Archivieren" aria-label="Archivieren"><Trash2 className="h-4 w-4" /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="border-t border-silver-300 p-4">
                    <Pagination page={vehiclesQuery.data.page} pages={vehiclesQuery.data.pages} onChange={setPage} />
                  </div>
                </>
              ) : (
                <EmptyState icon={CarFront} title="Keine Inserate gefunden" description="Erstellen Sie Ihr erstes Inserat oder ändern Sie die Filter." action={<Button onClick={() => { setEditing(null); setForm(emptyVehicle); setFormOpen(true); }}>Inserat erstellen</Button>} className="m-5" />
              )}
            </div>
          )}

          {tab === "inquiries" && (
            <div className="surface overflow-hidden">
              <div className="border-b border-silver-300 px-5 py-4">
                <h2 className="font-display text-lg font-semibold text-navy-900">Kundenanfragen</h2>
                <p className="mt-1 text-xs text-silver-600">{inquiriesQuery.data?.total ?? 0} Anfragen insgesamt</p>
              </div>
              {inquiriesQuery.isLoading ? (
                <div className="space-y-2 p-5">{Array.from({ length: 4 }, (_, i) => <div key={i} className="h-24 animate-pulse-soft rounded bg-silver-300/50" />)}</div>
              ) : inquiriesQuery.data?.items.length ? (
                <>
                  <div className="divide-y divide-silver-300">
                    {inquiriesQuery.data.items.map((inquiry) => (
                      <div key={inquiry.id} className="p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-navy-900">{inquiry.name} <span className="font-normal text-silver-600">· {inquiry.email}</span></p>
                            <p className="mt-0.5 text-xs text-silver-600">
                              {inquiry.vehicle_title ? <>Fahrzeug: <Link to={`/fahrzeuge/${inquiry.vehicle_id}`} className="text-steel-700 underline underline-offset-2">{inquiry.vehicle_title}</Link></> : "Allgemeine Anfrage"}
                              {inquiry.vehicle_price ? ` · ${formatPrice(inquiry.vehicle_price)}` : ""} · {formatDate(inquiry.created_at)}
                            </p>
                          </div>
                          <select
                            value={inquiry.status}
                            onChange={(event) => updateInquiry.mutate({ id: inquiry.id, status: event.target.value })}
                            className="h-9 rounded-md border border-silver-500/60 bg-white px-3 text-xs focus:border-steel focus:outline-none"
                            aria-label="Status der Anfrage"
                          >
                            {["new", "read", "responded", "closed"].map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
                          </select>
                        </div>
                        <p className="mt-3 whitespace-pre-line rounded-md bg-light px-4 py-3 text-sm leading-relaxed text-navy-800">{inquiry.message}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                          <span className={cn("rounded-sm border px-2 py-0.5 font-semibold", statusTone(inquiry.status))}>{statusLabel(inquiry.status)}</span>
                          {inquiry.phone && <a href={`tel:${inquiry.phone}`} className="text-steel-700 underline underline-offset-2">{inquiry.phone}</a>}
                          <a href={`mailto:${inquiry.email}`} className="text-steel-700 underline underline-offset-2">Antwort per E-Mail</a>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-silver-300 p-4"><Pagination page={inquiriesQuery.data.page} pages={inquiriesQuery.data.pages} onChange={setPage} /></div>
                </>
              ) : (
                <EmptyState icon={MessageSquare} title="Keine Anfragen vorhanden" description="Kundenanfragen zu Ihren Inseraten erscheinen hier." />
              )}
            </div>
          )}

          {tab === "profile" && (
            <div className="space-y-5">
              {profileQuery.isLoading ? (
                <div className="h-80 animate-pulse-soft rounded-lg bg-silver-300/50" />
              ) : profileQuery.data && (
                <ProfileForm
                  dealer={profileQuery.data}
                  onSaved={() => { invalidateAll(); }}
                  onRequestVerification={() => requestVerification.mutate()}
                />
              )}
              <div className="surface p-5">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-steel" />
                  <h2 className="font-display text-base font-semibold text-navy-900">Verifizierungsdokumente</h2>
                </div>
                <p className="mt-1 text-xs text-silver-600">Laden Sie Handelsregisterauszug oder Gewerbeanmeldung hoch (PDF, JPG oder PNG, max. 10 MB).</p>
                <form
                  className="mt-4 flex flex-wrap items-end gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (documentFile) uploadDocument.mutate();
                  }}
                >
                  <label className="min-w-[180px] flex-1 space-y-1.5">
                    <span className="text-[13px] font-medium text-navy-800">Dokumenttyp</span>
                    <select value={documentType} onChange={(e) => setDocumentType(e.target.value)} className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 text-sm focus:border-steel focus:outline-none">
                      {["Handelsregisterauszug", "Gewerbeanmeldung", "ID der Ansprechperson", "Sonstiges"].map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </label>
                  <label className="min-w-[200px] flex-1 space-y-1.5">
                    <span className="text-[13px] font-medium text-navy-800">Datei</span>
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setDocumentFile(e.target.files?.[0] ?? null)} className="block w-full text-xs text-silver-600 file:mr-3 file:rounded-md file:border-0 file:bg-navy-900 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white" />
                  </label>
                  <Button type="submit" disabled={!documentFile || uploadDocument.isPending}><Upload className="h-4 w-4" /> Hochladen</Button>
                </form>
                <div className="mt-5 divide-y divide-silver-300 border-t border-silver-300">
                  {(documentsQuery.data ?? []).map((document) => (
                    <div key={document.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-medium text-navy-900">{document.document_type}</p>
                        <p className="text-xs text-silver-600">Hochgeladen am {formatDate(document.created_at)}</p>
                      </div>
                      <span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(document.status))}>{statusLabel(document.status)}</span>
                    </div>
                  ))}
                  {documentsQuery.data?.length === 0 && <p className="py-4 text-xs text-silver-600">Noch keine Dokumente hochgeladen.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        title={editing ? "Inserat bearbeiten" : "Neues Inserat"}
        description="Pflichtfelder sind mit * markiert."
        className="max-w-3xl"
      >
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            saveVehicle.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Marke *" value={form.manufacturer_id} options={(manufacturersQuery.data ?? []).map((m) => ({ value: m.id, label: m.name }))} placeholder="Bitte wählen" onChange={(e) => setForm({ ...form, manufacturer_id: e.target.value, model_id: "" })} />
            <Select label="Modell *" value={form.model_id} options={models.map((m) => ({ value: m.id, label: m.name }))} placeholder="Bitte wählen" onChange={(e) => setForm({ ...form, model_id: e.target.value })} disabled={!form.manufacturer_id} />
            <Input label="Titel *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="z. B. BMW 320d Touring" required minLength={3} />
            <Input label="Variante" value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Zustand *" value={form.condition} options={[{ value: "used", label: "Gebrauchtwagen" }, { value: "new", label: "Neuwagen" }]} onChange={(e) => setForm({ ...form, condition: e.target.value as "new" | "used" })} />
            <Input label="Preis in € *" type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <Input label="Kilometer *" type="number" min={0} value={form.mileage_km} onChange={(e) => setForm({ ...form, mileage_km: e.target.value })} required />
            <Input label="Erstzulassung" type="date" value={form.first_registration} onChange={(e) => setForm({ ...form, first_registration: e.target.value })} />
            <Input label="Leistung in PS *" type="number" min={1} value={form.power_ps} onChange={(e) => setForm({ ...form, power_ps: e.target.value })} required />
            <Input label="Leistung in kW" type="number" min={1} value={form.power_kw} onChange={(e) => setForm({ ...form, power_kw: e.target.value })} />
            <Select label="Kraftstoff *" value={form.fuel_type} options={["Benzin", "Diesel", "Elektro", "Hybrid", "Plug-in-Hybrid", "Gas"].map((v) => ({ value: v, label: v }))} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} />
            <Select label="Getriebe *" value={form.transmission} options={["Automatik", "Schaltgetriebe", "Halbautomatik"].map((v) => ({ value: v, label: v }))} onChange={(e) => setForm({ ...form, transmission: e.target.value })} />
            <Select label="Karosserie *" value={form.body_type} options={["Limousine", "Kombi", "SUV", "Cabriolet", "Coupé", "Hatchback", "Van", "Sportwagen", "Pickup"].map((v) => ({ value: v, label: v }))} onChange={(e) => setForm({ ...form, body_type: e.target.value })} />
            <Input label="Farbe" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            <Input label="Stadt *" value={form.location_city} onChange={(e) => setForm({ ...form, location_city: e.target.value })} required />
            <Input label="PLZ *" value={form.location_postal_code} onChange={(e) => setForm({ ...form, location_postal_code: e.target.value })} required minLength={4} />
          </div>
          <Textarea label="Beschreibung" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ausstattung, Zustand, Servicehistorie …" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-silver-300 pt-4">
            <label className="flex items-center gap-2 text-sm text-navy-800">
              <input type="checkbox" checked={form.status === "published"} onChange={(e) => setForm({ ...form, status: e.target.checked ? "published" : "draft" })} className="h-4 w-4 accent-steel" />
              Direkt veröffentlichen
            </label>
            <div className="flex gap-2">
              <Button variant="light" type="button" onClick={() => { setFormOpen(false); setEditing(null); }}>Abbrechen</Button>
              <Button type="submit" disabled={saveVehicle.isPending || !form.manufacturer_id || !form.model_id}>
                {saveVehicle.isPending ? "Speichern …" : "Speichern"}
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(imageVehicle)}
        onClose={() => { setImageVehicle(null); setFiles([]); }}
        title="Bilder verwalten"
        description="Das erste Bild wird als Titelbild verwendet. JPG, PNG oder WebP bis 10 MB."
        className="max-w-2xl"
      >
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (files.length) uploadImages.mutate();
          }}
        >
          <label className="block cursor-pointer rounded-lg border border-dashed border-steel/50 bg-steel/5 p-6 text-center transition hover:bg-steel/10">
            <ImagePlus className="mx-auto h-6 w-6 text-steel" />
            <span className="mt-2 block text-sm font-medium text-navy-900">Bilder auswählen</span>
            <span className="mt-1 block text-xs text-silver-600">Mehrfachauswahl möglich · maximal 12 Bilder pro Vorgang</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
          </label>
          {files.length > 0 && <p className="text-xs text-silver-600">{files.length} Datei(en) ausgewählt</p>}
          <Button type="submit" disabled={files.length === 0 || uploadImages.isPending} className="w-full">
            {uploadImages.isPending ? "Upload läuft …" : "Bilder hochladen"}
          </Button>
          {imageVehicleQuery.data && (
            <div className="grid grid-cols-3 gap-2 border-t border-silver-300 pt-4 sm:grid-cols-4">
              {imageVehicleQuery.data.images.map((image) => (
                <div key={image.id} className="group relative overflow-hidden rounded-md border border-silver-300">
                  <VehicleImage src={image.url} alt={image.alt ?? "Fahrzeugbild"} className="aspect-[4/3]" />
                  {image.is_primary && <span className="absolute left-1 top-1 rounded-sm bg-navy-900 px-1.5 py-0.5 text-[9px] text-white">Hauptbild</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-midnight/80 to-transparent p-1 opacity-0 transition group-hover:opacity-100">
                    {!image.is_primary && (
                      <button type="button" onClick={() => setPrimary.mutate({ vehicleId: String(imageVehicle), imageId: image.id })} className="rounded-sm bg-white/90 px-1.5 py-1 text-[9px] font-medium text-navy-900" aria-label="Als Hauptbild setzen">Hauptbild</button>
                    )}
                    <button type="button" onClick={() => deleteImage.mutate({ vehicleId: String(imageVehicle), imageId: image.id })} className="rounded-sm bg-white/90 p-1 text-red-600" aria-label="Bild löschen"><X className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
              {imageVehicleQuery.data.images.length === 0 && <p className="col-span-full text-center text-xs text-silver-600">Noch keine Bilder hochgeladen.</p>}
            </div>
          )}
        </form>
      </Modal>
    </>
  );
}

function formatKmShort(value: number): string {
  return `${formatNumber(value)} km`;
}

function ProfileForm({
  dealer,
  onSaved,
  onRequestVerification,
}: {
  dealer: Dealer;
  onSaved: () => void;
  onRequestVerification: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: dealer.name,
    description: dealer.description ?? "",
    street: dealer.street ?? "",
    postal_code: dealer.postal_code ?? "",
    city: dealer.city ?? "",
    phone: dealer.phone ?? "",
    email: dealer.email ?? "",
    website: dealer.website ?? "",
  });

  const mutation = useMutation({
    mutationFn: async () => {
      await api.patch("/dealer/profile", form);
    },
    onSuccess: () => { toast("Händlerprofil aktualisiert."); onSaved(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  return (
    <form className="surface space-y-5 p-6" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-navy-900">Händlerprofil</h2>
          <p className="mt-1 text-xs text-silver-600">Diese Angaben erscheinen auf Ihrem öffentlichen Profil.</p>
        </div>
        {dealer.verification_status !== "approved" && <Button type="button" variant="light" size="sm" onClick={onRequestVerification}>Verifizierung anfragen</Button>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Händlername" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Input label="E-Mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Straße" value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="PLZ" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} />
          <Input label="Stadt" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
        <Input label="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Input label="Webseite" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
      </div>
      <Textarea label="Beschreibung" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Speichern …" : "Profil speichern"}</Button>
    </form>
  );
}
