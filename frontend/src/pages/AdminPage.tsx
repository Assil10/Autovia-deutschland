import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity, BarChart3, BookOpen, CarFront, CheckCircle2, Flag, LayoutDashboard,
  Search, ShieldCheck, Trash2, UserCog, Users, XCircle,
} from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { AdminOverview } from "@/lib/types";
import { cn, formatDate, formatNumber, formatPrice, statusLabel, statusTone } from "@/lib/utils";

type Tab = "overview" | "users" | "dealers" | "vehicles" | "reports" | "catalogue" | "analytics";
type PageResult<T> = { items: T[]; total: number; page: number; pages: number };
type AdminUser = {
  id: string; email: string; full_name: string; role: string; is_active: boolean;
  created_at: string; dealer_name: string | null; dealer_status: string | null;
};
type AdminDealer = {
  id: string; name: string; slug: string; city: string | null; postal_code: string | null;
  verification_status: string; vehicle_count: number; owner_email: string | null;
  owner_name: string | null; created_at: string; rejection_reason: string | null;
};
type AdminVehicle = {
  id: string; title: string; dealer_name: string; price: number; status: string;
  condition: string; views_count: number; created_at: string; primary_image: string | null;
};
type Report = {
  id: string; vehicle_id: string | null; vehicle_title: string | null; reason: string;
  details: string | null; status: string; created_at: string;
};
type CatalogueManufacturer = {
  id: string; name: string; slug: string; country: string | null; is_popular: boolean; vehicle_count: number;
};
type CatalogueModel = {
  id: string; name: string; slug: string; manufacturer_id: string; manufacturer_name: string; body_type: string | null;
};
type Analytics = {
  by_fuel: Array<{ name: string; count: number }>;
  by_body: Array<{ name: string; count: number }>;
  average_price: number; min_price: number; max_price: number;
  monthly_listings: Array<{ month: string; label: string; count: number }>;
  monthly_inquiries: Array<{ month: string; label: string; count: number }>;
};

const PIE_COLORS = ["#6685AB", "#1C2A3C", "#93A1B3", "#D5DCE5", "#2F8F6B", "#B7791F"];

export function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("overview");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [rejectDealer, setRejectDealer] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [manufacturerForm, setManufacturerForm] = useState({ name: "", slug: "", country: "" });
  const [modelForm, setModelForm] = useState({ name: "", slug: "", manufacturer_id: "", body_type: "" });

  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const { data } = await api.get<AdminOverview>("/admin/overview");
      return data;
    },
  });

  const usersQuery = useQuery({
    queryKey: ["admin-users", q, page],
    queryFn: async () => {
      const { data } = await api.get<PageResult<AdminUser>>("/admin/users", { params: { q: q || undefined, page, page_size: 20 } });
      return data;
    },
    enabled: tab === "users",
  });

  const dealersQuery = useQuery({
    queryKey: ["admin-dealers", status, q],
    queryFn: async () => {
      const { data } = await api.get<AdminDealer[]>("/admin/dealers", { params: { status: status || undefined, q: q || undefined } });
      return data;
    },
    enabled: tab === "dealers",
  });

  const vehiclesQuery = useQuery({
    queryKey: ["admin-vehicles", status, q, page],
    queryFn: async () => {
      const { data } = await api.get<PageResult<AdminVehicle>>("/admin/vehicles", { params: { status: status || undefined, q: q || undefined, page, page_size: 20 } });
      return data;
    },
    enabled: tab === "vehicles",
  });

  const reportsQuery = useQuery({
    queryKey: ["admin-reports", status],
    queryFn: async () => {
      const { data } = await api.get<Report[]>("/admin/reports", { params: { status: status || undefined } });
      return data;
    },
    enabled: tab === "reports",
  });

  const catalogueQuery = useQuery({
    queryKey: ["admin-catalogue"],
    queryFn: async () => {
      const [manufacturers, models] = await Promise.all([
        api.get<CatalogueManufacturer[]>("/admin/manufacturers"),
        api.get<CatalogueModel[]>("/admin/models"),
      ]);
      return { manufacturers: manufacturers.data, models: models.data };
    },
    enabled: tab === "catalogue",
  });

  const analyticsQuery = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const { data } = await api.get<Analytics>("/admin/analytics");
      return data;
    },
    enabled: tab === "analytics" || tab === "overview",
  });

  const invalidate = () => {
    ["admin-overview", "admin-users", "admin-dealers", "admin-vehicles", "admin-reports", "admin-catalogue", "admin-analytics"].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };

  const setUserActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      await api.patch(`/admin/users/${id}/status`, { is_active });
    },
    onSuccess: () => { toast("Benutzerstatus aktualisiert."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const approveDealer = useMutation({
    mutationFn: async (id: string) => { await api.post(`/admin/dealers/${id}/approve`); },
    onSuccess: () => { toast("Händler freigegeben."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const rejectDealerMutation = useMutation({
    mutationFn: async () => {
      await api.post(`/admin/dealers/${rejectDealer}/reject`, { reason: rejectReason });
    },
    onSuccess: () => { toast("Händler abgelehnt."); setRejectDealer(null); setRejectReason(""); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const moderateVehicle = useMutation({
    mutationFn: async ({ id, status: next }: { id: string; status: string }) => {
      await api.patch(`/admin/vehicles/${id}/status`, { status: next });
    },
    onSuccess: () => { toast("Inserat moderiert."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const resolveReport = useMutation({
    mutationFn: async ({ id, status: next }: { id: string; status: string }) => {
      await api.patch(`/admin/reports/${id}`, null, { params: { status: next } });
    },
    onSuccess: () => { toast("Meldung aktualisiert."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const createManufacturer = useMutation({
    mutationFn: async () => {
      await api.post("/admin/manufacturers", {
        name: manufacturerForm.name,
        slug: manufacturerForm.slug,
        country: manufacturerForm.country || null,
      });
    },
    onSuccess: () => { toast("Hersteller angelegt."); setManufacturerForm({ name: "", slug: "", country: "" }); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const deleteManufacturer = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/admin/manufacturers/${id}`); },
    onSuccess: () => { toast("Hersteller gelöscht."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const createModel = useMutation({
    mutationFn: async () => {
      await api.post("/admin/models", {
        name: modelForm.name, slug: modelForm.slug,
        manufacturer_id: modelForm.manufacturer_id,
        body_type: modelForm.body_type || null,
      });
    },
    onSuccess: () => { toast("Modell angelegt."); setModelForm({ name: "", slug: "", manufacturer_id: "", body_type: "" }); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const deleteModel = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/admin/models/${id}`); },
    onSuccess: () => { toast("Modell gelöscht."); invalidate(); },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const tabs: Array<{ key: Tab; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { key: "overview", label: "Übersicht", icon: LayoutDashboard },
    { key: "users", label: "Benutzer", icon: Users },
    { key: "dealers", label: "Händler", icon: ShieldCheck, badge: overviewQuery.data?.dealers_pending },
    { key: "vehicles", label: "Inserate", icon: CarFront },
    { key: "reports", label: "Meldungen", icon: Flag, badge: overviewQuery.data?.open_reports },
    { key: "catalogue", label: "Katalog", icon: BookOpen },
    { key: "analytics", label: "Analysen", icon: BarChart3 },
  ];

  return (
    <>
      <PageHeader eyebrow="Administration" title="AUTOVIA Kontrollzentrum." description="Benutzer, Händler, Inserate und Katalog an einem Ort verwalten." />
      <div className="container grid gap-8 py-10 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav className="surface space-y-1 p-1.5" aria-label="Administration Navigation">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => { setTab(item.key); setPage(1); setStatus(""); setQ(""); }}
                className={cn("flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition", tab === item.key ? "bg-navy-900 text-white" : "text-navy-800 hover:bg-silver-200")}
              >
                <span className="flex items-center gap-2.5"><item.icon className="h-4 w-4" /> {item.label}</span>
                {item.badge !== undefined && item.badge > 0 && <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold", tab === item.key ? "bg-white/20" : "bg-amber-100 text-amber-800")}>{item.badge}</span>}
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 space-y-6">
          {tab === "overview" && <Overview data={overviewQuery.data} analytics={analyticsQuery.data} isLoading={overviewQuery.isLoading} />}

          {tab === "users" && (
            <AdminCard title="Benutzerverwaltung" description="Alle registrierten Konten und ihre Rollen.">
              <FilterBar q={q} setQ={(value) => { setQ(value); setPage(1); }} status={status} setStatus={(value) => { setStatus(value); setPage(1); }} statuses={["customer", "dealer", "admin"]} statusPlaceholder="Alle Rollen" />
              {usersQuery.isLoading ? <LoadingRows /> : usersQuery.data?.items.length ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="table-shell">
                      <thead><tr><th>Name</th><th>E-Mail</th><th>Rolle</th><th>Status</th><th>Registriert</th><th className="text-right">Aktion</th></tr></thead>
                      <tbody>
                        {usersQuery.data.items.map((user) => (
                          <tr key={user.id}>
                            <td><p className="font-medium">{user.full_name}</p>{user.dealer_name && <p className="text-xs text-silver-600">{user.dealer_name}</p>}</td>
                            <td className="whitespace-nowrap text-xs">{user.email}</td>
                            <td><Badge tone={user.role === "admin" ? "dark" : user.role === "dealer" ? "steel" : "neutral"}>{user.role === "customer" ? "Kunde" : user.role === "dealer" ? "Händler" : "Admin"}</Badge></td>
                            <td><Badge tone={user.is_active ? "success" : "danger"}>{user.is_active ? "Aktiv" : "Deaktiviert"}</Badge></td>
                            <td className="whitespace-nowrap text-xs">{formatDate(user.created_at)}</td>
                            <td className="text-right">
                              <Button size="sm" variant="light" onClick={() => setUserActive.mutate({ id: user.id, is_active: !user.is_active })}>
                                {user.is_active ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                {user.is_active ? "Deaktivieren" : "Aktivieren"}
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="border-t border-silver-300 p-4"><Pagination page={usersQuery.data.page} pages={usersQuery.data.pages} onChange={setPage} /></div>
                </>
              ) : <EmptyState icon={Users} title="Keine Benutzer gefunden" description="Passen Sie Ihre Suche an." />}
            </AdminCard>
          )}

          {tab === "dealers" && (
            <AdminCard title="Händlerverifizierung" description="Prüfen und freigeben oder ablehnen.">
              <FilterBar q={q} setQ={setQ} status={status} setStatus={setStatus} statuses={["pending", "approved", "rejected"]} statusPlaceholder="Alle Status" />
              {dealersQuery.isLoading ? <LoadingRows /> : dealersQuery.data?.length ? (
                <div className="divide-y divide-silver-300">
                  {dealersQuery.data.map((dealer) => (
                    <div key={dealer.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy-900">{dealer.name}</p>
                        <p className="mt-0.5 text-xs text-silver-600">{dealer.postal_code} {dealer.city} · {dealer.vehicle_count} Fahrzeuge · {dealer.owner_name ?? "–"} ({dealer.owner_email ?? "–"})</p>
                        {dealer.rejection_reason && <p className="mt-1 text-xs text-red-600">Grund: {dealer.rejection_reason}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(dealer.verification_status))}>{statusLabel(dealer.verification_status)}</span>
                        {dealer.verification_status !== "approved" && (
                          <Button size="sm" variant="light" onClick={() => approveDealer.mutate(dealer.id)}><CheckCircle2 className="h-3.5 w-3.5" /> Freigeben</Button>
                        )}
                        {dealer.verification_status !== "rejected" && (
                          <Button size="sm" variant="ghost" onClick={() => { setRejectDealer(dealer.id); setRejectReason(""); }}><XCircle className="h-3.5 w-3.5" /> Ablehnen</Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <EmptyState icon={ShieldCheck} title="Keine Händler gefunden" description="Passen Sie die Filter an." />}
            </AdminCard>
          )}

          {tab === "vehicles" && (
            <AdminCard title="Inseratemoderation" description="Status von Fahrzeugen ändern und Inserate prüfen.">
              <FilterBar q={q} setQ={(value) => { setQ(value); setPage(1); }} status={status} setStatus={(value) => { setStatus(value); setPage(1); }} statuses={["draft", "published", "reserved", "sold", "archived"]} statusPlaceholder="Alle Status" />
              {vehiclesQuery.isLoading ? <LoadingRows /> : vehiclesQuery.data?.items.length ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="table-shell">
                      <thead><tr><th>Fahrzeug</th><th>Händler</th><th>Preis</th><th>Status</th><th className="text-right">Moderation</th></tr></thead>
                      <tbody>
                        {vehiclesQuery.data.items.map((vehicle) => (
                          <tr key={vehicle.id}>
                            <td>
                              <div className="flex items-center gap-3">
                                <VehicleImage src={vehicle.primary_image} alt={vehicle.title} className="h-12 w-16 shrink-0 rounded-sm" />
                                <div className="min-w-0"><p className="truncate font-medium">{vehicle.title}</p><p className="text-xs text-silver-600">{formatNumber(vehicle.views_count)} Aufrufe</p></div>
                              </div>
                            </td>
                            <td className="text-xs">{vehicle.dealer_name}</td>
                            <td className="whitespace-nowrap font-medium">{formatPrice(vehicle.price)}</td>
                            <td><span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(vehicle.status))}>{statusLabel(vehicle.status)}</span></td>
                            <td>
                              <select
                                value={vehicle.status}
                                onChange={(event) => moderateVehicle.mutate({ id: vehicle.id, status: event.target.value })}
                                className="h-9 rounded-md border border-silver-500/60 bg-white px-2 text-xs focus:border-steel focus:outline-none"
                                aria-label="Status ändern"
                              >
                                {["draft", "published", "reserved", "sold", "archived"].map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="border-t border-silver-300 p-4"><Pagination page={vehiclesQuery.data.page} pages={vehiclesQuery.data.pages} onChange={setPage} /></div>
                </>
              ) : <EmptyState icon={CarFront} title="Keine Inserate gefunden" description="Passen Sie die Filter an." />}
            </AdminCard>
          )}

          {tab === "reports" && (
            <AdminCard title="Gemeldete Inserate" description="Meldungen prüfen und bearbeiten.">
              <FilterBar q="" setQ={() => undefined} status={status} setStatus={setStatus} statuses={["open", "resolved", "dismissed"]} statusPlaceholder="Alle Status" hideSearch />
              {reportsQuery.isLoading ? <LoadingRows /> : reportsQuery.data?.length ? (
                <div className="divide-y divide-silver-300">
                  {reportsQuery.data.map((report) => (
                    <div key={report.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-navy-900">{report.reason}</p>
                          <p className="mt-0.5 text-xs text-silver-600">{report.vehicle_title ?? "Unbekanntes Fahrzeug"} · {formatDate(report.created_at)}</p>
                        </div>
                        <span className={cn("rounded-sm border px-2 py-0.5 text-[10px] font-semibold", statusTone(report.status))}>{statusLabel(report.status)}</span>
                      </div>
                      {report.details && <p className="mt-2 text-sm text-silver-600">{report.details}</p>}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button size="sm" variant="light" onClick={() => resolveReport.mutate({ id: report.id, status: "resolved" })}>Erledigt</Button>
                        <Button size="sm" variant="ghost" onClick={() => resolveReport.mutate({ id: report.id, status: "dismissed" })}>Verwerfen</Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : <EmptyState icon={Flag} title="Keine Meldungen vorhanden" description="Aktuell liegen keine Meldungen vor." />}
            </AdminCard>
          )}

          {tab === "catalogue" && (
            <div className="space-y-6">
              <AdminCard title="Hersteller" description="Marken im Katalog verwalten.">
                <form className="grid gap-3 border-b border-silver-300 bg-light/50 p-5 sm:grid-cols-[1fr_1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); createManufacturer.mutate(); }}>
                  <Input placeholder="Name" value={manufacturerForm.name} onChange={(e) => setManufacturerForm({ ...manufacturerForm, name: e.target.value })} required />
                  <Input placeholder="Slug" value={manufacturerForm.slug} onChange={(e) => setManufacturerForm({ ...manufacturerForm, slug: e.target.value })} required />
                  <Input placeholder="Land (optional)" value={manufacturerForm.country} onChange={(e) => setManufacturerForm({ ...manufacturerForm, country: e.target.value })} />
                  <Button type="submit" disabled={createManufacturer.isPending}><PlusIcon /> Hinzufügen</Button>
                </form>
                <div className="divide-y divide-silver-300">
                  {catalogueQuery.data?.manufacturers.map((manufacturer) => (
                    <div key={manufacturer.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <div><p className="font-medium text-navy-900">{manufacturer.name}</p><p className="text-xs text-silver-600">/{manufacturer.slug} · {manufacturer.vehicle_count} Fahrzeuge</p></div>
                      <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Hersteller ${manufacturer.name} löschen?`)) deleteManufacturer.mutate(manufacturer.id); }} aria-label="Hersteller löschen"><Trash2 className="h-4 w-4 text-silver-600" /></Button>
                    </div>
                  ))}
                </div>
              </AdminCard>

              <AdminCard title="Modelle" description="Fahrzeugmodelle den Herstellern zuordnen.">
                <form className="grid gap-3 border-b border-silver-300 bg-light/50 p-5 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); createModel.mutate(); }}>
                  <Input placeholder="Modellname" value={modelForm.name} onChange={(e) => setModelForm({ ...modelForm, name: e.target.value })} required />
                  <Input placeholder="Slug" value={modelForm.slug} onChange={(e) => setModelForm({ ...modelForm, slug: e.target.value })} required />
                  <select value={modelForm.manufacturer_id} onChange={(e) => setModelForm({ ...modelForm, manufacturer_id: e.target.value })} className="h-11 rounded-md border border-silver-500/70 bg-white px-3 text-sm" required>
                    <option value="">Hersteller wählen</option>
                    {(catalogueQuery.data?.manufacturers ?? []).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                  <Input placeholder="Karosserie (optional)" value={modelForm.body_type} onChange={(e) => setModelForm({ ...modelForm, body_type: e.target.value })} />
                  <Button type="submit" disabled={createModel.isPending || !modelForm.manufacturer_id}>Hinzufügen</Button>
                </form>
                <div className="max-h-96 divide-y divide-silver-300 overflow-y-auto">
                  {catalogueQuery.data?.models.map((model) => (
                    <div key={model.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                      <p><span className="font-medium text-navy-900">{model.name}</span> <span className="text-xs text-silver-600">· {model.manufacturer_name}</span></p>
                      <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Modell ${model.name} löschen?`)) deleteModel.mutate(model.id); }} aria-label="Modell löschen"><Trash2 className="h-4 w-4 text-silver-600" /></Button>
                    </div>
                  ))}
                </div>
              </AdminCard>
            </div>
          )}

          {tab === "analytics" && <AnalyticsPanel data={analyticsQuery.data} isLoading={analyticsQuery.isLoading} />}
        </div>
      </div>

      <Modal open={Boolean(rejectDealer)} onClose={() => setRejectDealer(null)} title="Händler ablehnen" description="Der Grund wird dem Händler angezeigt.">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); rejectDealerMutation.mutate(); }}>
          <Input label="Begründung" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} required minLength={3} placeholder="z. B. Dokumente unvollständig" />
          <div className="flex justify-end gap-2">
            <Button variant="light" type="button" onClick={() => setRejectDealer(null)}>Abbrechen</Button>
            <Button type="submit" variant="danger" disabled={rejectDealerMutation.isPending || rejectReason.length < 3}>Ablehnen</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function PlusIcon() {
  return <span className="text-base leading-none">+</span>;
}

function AdminCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="surface overflow-hidden">
      <div className="border-b border-silver-300 px-5 py-4">
        <h2 className="font-display text-lg font-semibold text-navy-900">{title}</h2>
        <p className="mt-1 text-xs text-silver-600">{description}</p>
      </div>
      {children}
    </div>
  );
}

function FilterBar({
  q, setQ, status, setStatus, statuses, statusPlaceholder, hideSearch,
}: {
  q: string; setQ: (value: string) => void; status: string; setStatus: (value: string) => void;
  statuses: string[]; statusPlaceholder: string; hideSearch?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-3 border-b border-silver-300 bg-light/50 p-4">
      {!hideSearch && (
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-600" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen" className="h-9 w-full rounded-md border border-silver-500/60 bg-white pl-9 pr-3 text-sm focus:border-steel focus:outline-none" />
        </div>
      )}
      <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-md border border-silver-500/60 bg-white px-3 text-sm focus:border-steel focus:outline-none">
        <option value="">{statusPlaceholder}</option>
        {statuses.map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
      </select>
    </div>
  );
}

function LoadingRows() {
  return <div className="space-y-2 p-5">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-14 animate-pulse-soft rounded bg-silver-300/50" />)}</div>;
}

function Overview({ data, analytics, isLoading }: { data?: AdminOverview; analytics?: Analytics; isLoading: boolean }) {
  if (isLoading || !data) return <LoadingRows />;
  const cards = [
    { label: "Nutzer", value: data.users_total, icon: Users },
    { label: "Händler", value: data.dealers_total, icon: ShieldCheck },
    { label: "Fahrzeuge", value: data.vehicles_total, icon: CarFront },
    { label: "Anfragen", value: data.inquiries_total, icon: Activity },
    { label: "Merklisten-Einträge", value: data.favorites_total, icon: UserCog },
    { label: "Aufrufe", value: data.views_total, icon: BarChart3 },
    { label: "Offene Meldungen", value: data.open_reports, icon: Flag },
    { label: "Neue Anfragen", value: data.inquiries_new, icon: Activity },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-silver-600">{card.label}</span>
              <card.icon className="h-4 w-4 text-steel" />
            </div>
            <p className="mt-2 font-display text-2xl font-semibold text-navy-900">{formatNumber(card.value)}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Neue Inserate</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthly_listings} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs><linearGradient id="adminListings" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6685AB" stopOpacity={0.4} /><stop offset="100%" stopColor="#6685AB" stopOpacity={0.02} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EF" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 6, border: "1px solid #D5DCE5", fontSize: 12 }} />
                <Area type="monotone" dataKey="count" name="Inserate" stroke="#4F6B8E" strokeWidth={2} fill="url(#adminListings)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Anfragen im Zeitverlauf</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_inquiries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EF" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 6, border: "1px solid #D5DCE5", fontSize: 12 }} />
                <Bar dataKey="count" name="Anfragen" fill="#1C2A3C" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Top-Marken</h2>
          <div className="mt-4 space-y-3">
            {data.top_manufacturers.map((item, index) => (
              <div key={item.name} className="flex items-center gap-3 text-sm">
                <span className="w-5 text-xs text-silver-600">{index + 1}</span>
                <span className="flex-1 text-navy-900">{item.name}</span>
                <span className="text-xs text-silver-600">{item.count} Fahrzeuge</span>
              </div>
            ))}
          </div>
        </div>
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Top-Händler</h2>
          <div className="mt-4 space-y-3">
            {data.top_dealers.map((item, index) => (
              <div key={item.name} className="flex items-center gap-3 text-sm">
                <span className="w-5 text-xs text-silver-600">{index + 1}</span>
                <span className="flex-1 truncate text-navy-900">{item.name}</span>
                <span className="text-xs text-silver-600">{item.count} Fahrzeuge</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {analytics && (
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Preisniveau</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-md bg-light p-4"><p className="text-xs text-silver-600">Durchschnitt</p><p className="mt-1 font-display text-xl font-semibold">{formatPrice(analytics.average_price)}</p></div>
            <div className="rounded-md bg-light p-4"><p className="text-xs text-silver-600">Minimum</p><p className="mt-1 font-display text-xl font-semibold">{formatPrice(analytics.min_price)}</p></div>
            <div className="rounded-md bg-light p-4"><p className="text-xs text-silver-600">Maximum</p><p className="mt-1 font-display text-xl font-semibold">{formatPrice(analytics.max_price)}</p></div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsPanel({ data, isLoading }: { data?: Analytics; isLoading: boolean }) {
  if (isLoading || !data) return <LoadingRows />;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Ø Fahrzeugpreis", value: formatPrice(data.average_price) },
          { label: "Günstigstes Inserat", value: formatPrice(data.min_price) },
          { label: "Teuerstes Inserat", value: formatPrice(data.max_price) },
        ].map((card) => (
          <div key={card.label} className="surface p-5"><p className="text-xs text-silver-600">{card.label}</p><p className="mt-1 font-display text-xl font-semibold text-navy-900">{card.value}</p></div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Fahrzeuge nach Kraftstoff</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.by_fuel} dataKey="count" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2} label={(entry) => `${entry.name}: ${entry.count}`}>
                  {data.by_fuel.map((_, index) => <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 6, border: "1px solid #D5DCE5", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="surface p-5">
          <h2 className="font-display text-base font-semibold text-navy-900">Karosserieformen</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_body} layout="vertical" margin={{ top: 4, right: 16, left: 24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EF" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" width={90} tick={{ fontSize: 10, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 6, border: "1px solid #D5DCE5", fontSize: 12 }} />
                <Bar dataKey="count" name="Fahrzeuge" fill="#6685AB" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
