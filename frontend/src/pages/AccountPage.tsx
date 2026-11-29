import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark, CarFront, Heart, KeyRound, LayoutDashboard, LogOut, Mail, MessageSquare, Settings, ShieldCheck, Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { Inquiry, SavedSearch } from "@/lib/types";
import { formatDate, initials, statusLabel, statusTone } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Tab = "overview" | "searches" | "inquiries" | "settings";

export function AccountPage() {
  const { user, logout, refresh } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("overview");
  const [profile, setProfile] = useState({
    full_name: user?.full_name ?? "",
    phone: user?.profile?.phone ?? "",
    street: user?.profile?.street ?? "",
    postal_code: user?.profile?.postal_code ?? "",
    city: user?.profile?.city ?? "",
    preferred_contact: user?.profile?.preferred_contact ?? "email",
    newsletter_opt_in: user?.profile?.newsletter_opt_in ?? false,
  });
  const [passwords, setPasswords] = useState({ current_password: "", new_password: "" });

  useEffect(() => {
    if (!user) return;
    setProfile({
      full_name: user.full_name,
      phone: user.profile?.phone ?? "",
      street: user.profile?.street ?? "",
      postal_code: user.profile?.postal_code ?? "",
      city: user.profile?.city ?? "",
      preferred_contact: user.profile?.preferred_contact ?? "email",
      newsletter_opt_in: user.profile?.newsletter_opt_in ?? false,
    });
  }, [user]);

  const searchesQuery = useQuery({
    queryKey: ["saved-searches"],
    queryFn: async () => {
      const { data } = await api.get<SavedSearch[]>("/saved-searches");
      return data;
    },
    enabled: tab === "searches",
  });

  const inquiriesQuery = useQuery({
    queryKey: ["inquiries"],
    queryFn: async () => {
      const { data } = await api.get<Inquiry[]>("/inquiries");
      return data;
    },
    enabled: tab === "inquiries",
  });

  const favoritesQuery = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data } = await api.get<{ id: string }[]>("/favorites");
      return data;
    },
  });

  const profileMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.patch("/users/me", profile);
      return data;
    },
    onSuccess: async () => {
      await refresh();
      toast("Ihre Angaben wurden gespeichert.");
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      await api.post("/users/me/password", passwords);
    },
    onSuccess: () => {
      setPasswords({ current_password: "", new_password: "" });
      toast("Ihr Passwort wurde geändert.");
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  const deleteSearch = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/saved-searches/${id}`);
    },
    onSuccess: () => {
      toast("Gespeicherte Suche gelöscht.");
      queryClient.invalidateQueries({ queryKey: ["saved-searches"] });
    },
    onError: (error) => toast(getApiError(error), "error"),
  });

  if (!user) return null;

  const tabs: Array<{ key: Tab; label: string; icon: typeof Settings }> = [
    { key: "overview", label: "Übersicht", icon: LayoutDashboard },
    { key: "searches", label: "Gespeicherte Suchen", icon: Bookmark },
    { key: "inquiries", label: "Anfragen", icon: MessageSquare },
    { key: "settings", label: "Einstellungen", icon: Settings },
  ];

  return (
    <>
      <PageHeader eyebrow="Mein Konto" title={`Hallo, ${user.full_name.split(" ")[0]}.`} description="Verwalten Sie Ihr Profil, Ihre Suchen und Anfragen an Händler." />
      <div className="container grid gap-8 py-10 lg:grid-cols-[250px_1fr]">
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-navy-900 text-sm font-semibold text-white">{initials(user.full_name)}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-navy-900">{user.full_name}</p>
                <p className="truncate text-xs text-silver-600">{user.email}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Badge tone="steel">{user.role === "customer" ? "Kunde" : user.role === "dealer" ? "Händler" : "Administrator"}</Badge>
              <Badge tone="success">Aktiv</Badge>
            </div>
          </div>
          <nav className="surface overflow-hidden p-1.5" aria-label="Kontobereiche">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm font-medium transition",
                  tab === item.key ? "bg-navy-900 text-white" : "text-navy-800 hover:bg-silver-200",
                )}
              >
                <item.icon className="h-4 w-4" /> {item.label}
              </button>
            ))}
          </nav>
          <div className="surface space-y-1 p-1.5">
            <Link to="/merkliste" className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-navy-800 transition hover:bg-silver-200">
              <Heart className="h-4 w-4 text-steel" /> Merkliste öffnen
            </Link>
            {user.role === "dealer" && (
              <Link to="/haendler-portal" className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-navy-800 transition hover:bg-silver-200">
                <LayoutDashboard className="h-4 w-4 text-steel" /> Händlerportal
              </Link>
            )}
            {user.role === "admin" && (
              <Link to="/admin" className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium text-navy-800 transition hover:bg-silver-200">
                <ShieldCheck className="h-4 w-4 text-steel" /> Administration
              </Link>
            )}
            <button
              type="button"
              onClick={() => { logout(); navigate("/"); toast("Sie wurden abgemeldet."); }}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm font-medium text-navy-800 transition hover:bg-silver-200"
            >
              <LogOut className="h-4 w-4 text-steel" /> Abmelden
            </button>
          </div>
        </aside>

        <div className="min-w-0">
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { label: "Merkliste", value: favoritesQuery.data?.length ?? 0, icon: Heart, to: "/merkliste" },
                  { label: "Gespeicherte Suchen", value: searchesQuery.data?.length ?? "–", icon: Bookmark, to: "/konto" },
                  { label: "Anfragen", value: inquiriesQuery.data?.length ?? "–", icon: MessageSquare, to: "/konto" },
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
              <div className="surface p-6">
                <h2 className="font-display text-lg font-semibold text-navy-900">Ihr AUTOVIA-Konto</h2>
                <p className="mt-2 text-sm leading-relaxed text-silver-600">
                  Als registrierter Kunde können Sie Fahrzeuge merken, Suchen speichern und direkt mit Händlern kommunizieren. Ihre Daten werden ausschließlich für diese Funktionen verwendet.
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-silver-300 bg-light p-4">
                    <p className="flex items-center gap-2 text-xs font-medium text-silver-600"><Mail className="h-3.5 w-3.5 text-steel" /> E-Mail</p>
                    <p className="mt-1.5 text-sm font-medium text-navy-900">{user.email}</p>
                  </div>
                  <div className="rounded-md border border-silver-300 bg-light p-4">
                    <p className="flex items-center gap-2 text-xs font-medium text-silver-600"><CarFront className="h-3.5 w-3.5 text-steel" /> Mitglied seit</p>
                    <p className="mt-1.5 text-sm font-medium text-navy-900">{formatDate(user.created_at)}</p>
                  </div>
                </div>
                <Button className="mt-5" variant="light" onClick={() => setTab("settings")}>Profil bearbeiten</Button>
              </div>
            </div>
          )}

          {tab === "searches" && (
            <div className="surface overflow-hidden">
              <div className="border-b border-silver-300 px-6 py-4">
                <h2 className="font-display text-lg font-semibold text-navy-900">Gespeicherte Suchen</h2>
                <p className="mt-1 text-xs text-silver-600">Speichern Sie Filter in der Fahrzeugsuche, um später direkt darauf zurückzukehren.</p>
              </div>
              {searchesQuery.isLoading ? (
                <div className="space-y-2 p-6">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-16 animate-pulse-soft rounded-md bg-silver-300/50" />)}</div>
              ) : searchesQuery.data && searchesQuery.data.length > 0 ? (
                <div className="divide-y divide-silver-300">
                  {searchesQuery.data.map((search) => (
                    <div key={search.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-navy-900">{search.name}</p>
                        <p className="mt-1 text-xs text-silver-600">
                          {Object.keys(search.filters ?? {}).length} Filter · {search.result_count} Ergebnisse · {formatDate(search.created_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link to={`/fahrzeuge?${new URLSearchParams(search.filters ?? {}).toString()}`}>
                          <Button size="sm" variant="light">Ergebnisse öffnen</Button>
                        </Link>
                        <Button size="sm" variant="ghost" onClick={() => deleteSearch.mutate(search.id)} aria-label="Suche löschen">
                          <Trash2 className="h-4 w-4 text-silver-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-6 py-16 text-center text-sm text-silver-600">
                  Noch keine gespeicherten Suchen. <Link to="/fahrzeuge" className="text-steel-700 underline underline-offset-2">Fahrzeuge suchen</Link>
                </div>
              )}
            </div>
          )}

          {tab === "inquiries" && (
            <div className="surface overflow-hidden">
              <div className="border-b border-silver-300 px-6 py-4">
                <h2 className="font-display text-lg font-semibold text-navy-900">Meine Anfragen</h2>
                <p className="mt-1 text-xs text-silver-600">Alle Anfragen, die Sie an Händler gesendet haben.</p>
              </div>
              {inquiriesQuery.isLoading ? (
                <div className="space-y-2 p-6">{Array.from({ length: 3 }, (_, i) => <div key={i} className="h-20 animate-pulse-soft rounded-md bg-silver-300/50" />)}</div>
              ) : inquiriesQuery.data && inquiriesQuery.data.length > 0 ? (
                <div className="divide-y divide-silver-300">
                  {inquiriesQuery.data.map((inquiry) => (
                    <div key={inquiry.id} className="px-6 py-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-navy-900">{inquiry.vehicle?.title ?? "Fahrzeuganfrage"}</p>
                          <p className="mt-0.5 text-xs text-silver-600">{inquiry.dealer_name ?? "Händler"} · {formatDate(inquiry.created_at)}</p>
                        </div>
                        <span className={cn("rounded-sm border px-2 py-0.5 text-[11px] font-semibold", statusTone(inquiry.status))}>{statusLabel(inquiry.status)}</span>
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm text-silver-600">{inquiry.message}</p>
                      {inquiry.vehicle && <Link to={`/fahrzeuge/${inquiry.vehicle.id}`} className="mt-2 inline-block text-xs font-medium text-steel-700 underline underline-offset-2">Fahrzeug ansehen</Link>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-6 py-16 text-center text-sm text-silver-600">Sie haben noch keine Anfragen gesendet.</div>
              )}
            </div>
          )}

          {tab === "settings" && (
            <div className="space-y-6">
              <form
                className="surface space-y-5 p-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  profileMutation.mutate();
                }}
              >
                <div>
                  <h2 className="font-display text-lg font-semibold text-navy-900">Persönliche Angaben</h2>
                  <p className="mt-1 text-xs text-silver-600">Diese Daten verwenden wir für Ihre Anfragen an Händler.</p>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input label="Vollständiger Name" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
                  <Input label="Telefon" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                  <Input label="Straße" value={profile.street} onChange={(e) => setProfile({ ...profile, street: e.target.value })} />
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="PLZ" value={profile.postal_code} onChange={(e) => setProfile({ ...profile, postal_code: e.target.value })} />
                    <Input label="Stadt" value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
                  </div>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-[13px] font-medium text-navy-800">Bevorzugte Kontaktart</span>
                    <select value={profile.preferred_contact} onChange={(e) => setProfile({ ...profile, preferred_contact: e.target.value })} className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 text-sm focus:border-steel focus:outline-none">
                      <option value="email">E-Mail</option>
                      <option value="phone">Telefon</option>
                    </select>
                  </label>
                  <label className="flex items-end gap-2.5 pb-3 text-sm text-silver-600">
                    <input type="checkbox" checked={profile.newsletter_opt_in} onChange={(e) => setProfile({ ...profile, newsletter_opt_in: e.target.checked })} className="h-4 w-4 accent-steel" />
                    Markt-Updates per E-Mail
                  </label>
                </div>
                <Button type="submit" disabled={profileMutation.isPending}>{profileMutation.isPending ? "Speichern …" : "Änderungen speichern"}</Button>
              </form>

              <form
                className="surface space-y-5 p-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  passwordMutation.mutate();
                }}
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-steel" />
                  <h2 className="font-display text-lg font-semibold text-navy-900">Passwort ändern</h2>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Input label="Aktuelles Passwort" type="password" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} required />
                  <Input label="Neues Passwort" type="password" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} hint="Mindestens 8 Zeichen mit Buchstaben und Zahlen." required minLength={8} />
                </div>
                <Button type="submit" variant="dark" disabled={passwordMutation.isPending || passwords.new_password.length < 8}>Passwort aktualisieren</Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
