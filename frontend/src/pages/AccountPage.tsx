import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Bookmark,
  CarFront,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CountUpNumber } from "@/components/private/CountUpNumber";
import { PrivateHero } from "@/components/private/PrivateHero";
import { CompactFavoriteCard } from "@/components/private/PrivateVehicleCards";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import type { Favorite, Inquiry, SavedSearch, User } from "@/lib/types";
import { cn, formatDate, initials, statusLabel } from "@/lib/utils";
import "@/styles/private-area.css";

type Tab = "overview" | "searches" | "inquiries" | "settings";

const DAY = 24 * 60 * 60 * 1000;

const SPARKLINES = [
  "M2 22 C16 22 18 12 30 15 S46 7 58 11 S74 3 98 5",
  "M2 20 C14 18 20 21 32 15 S48 18 60 10 S78 13 98 6",
  "M2 24 C18 20 22 8 36 13 S52 6 66 12 S82 4 98 8",
];

function roleLabel(user: User) {
  if (user.role === "dealer") return "Händler";
  if (user.role === "admin") return "Administrator";
  return "Kunde";
}

function profileCompletion(user: User) {
  const fields = [
    user.profile?.phone,
    user.profile?.street,
    user.profile?.postal_code,
    user.profile?.city,
    user.profile?.preferred_contact,
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

function inquiryTone(status: string) {
  if (status === "responded" || status === "closed") return "is-success";
  if (status === "read" || status === "open") return "is-warning";
  if (status === "new") return "is-steel";
  return "is-steel";
}

function StatBackdrop({ path }: { path: string }) {
  return (
    <svg className="private-sparkline text-steel-300" viewBox="0 0 100 30" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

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
  });

  const inquiriesQuery = useQuery({
    queryKey: ["inquiries"],
    queryFn: async () => {
      const { data } = await api.get<Inquiry[]>("/inquiries");
      return data;
    },
  });

  const favoritesQuery = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data } = await api.get<Favorite[]>("/favorites");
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

  const favorites = favoritesQuery.data ?? [];
  const searches = searchesQuery.data ?? [];
  const inquiries = inquiriesQuery.data ?? [];
  const firstName = user.full_name.split(" ")[0] || user.full_name;
  const completion = profileCompletion(user);
  const newFavorites = favorites.filter(
    (item) => Date.now() - new Date(item.created_at).getTime() <= 7 * DAY,
  ).length;
  const newInquiries = inquiries.filter((item) => item.status === "new").length;
  const recentFavorites = favorites.slice(0, 4);
  const recentInquiries = inquiries.slice(0, 3);

  const stats = [
    {
      label: "Merkliste",
      value: favorites.length,
      icon: Heart,
      hint: newFavorites > 0 ? `${newFavorites} neue diese Woche` : "Keine neuen diese Woche",
      onClick: () => navigate("/merkliste"),
    },
    {
      label: "Gespeicherte Suchen",
      value: searches.length,
      icon: Bookmark,
      hint: searches.length === 0 ? "Noch keine gespeicherte Suche – jetzt anlegen" : `${searches.length} Suchen gespeichert`,
      onClick: () => setTab("searches"),
    },
    {
      label: "Anfragen",
      value: inquiries.length,
      icon: MessageSquare,
      hint: newInquiries > 0 ? `${newInquiries} neue Anfragen` : "Alle Anfragen im Blick",
      onClick: () => setTab("inquiries"),
    },
  ];

  const tabs: Array<{ key: Tab; label: string; icon: typeof Settings }> = [
    { key: "overview", label: "Übersicht", icon: LayoutDashboard },
    { key: "searches", label: "Gespeicherte Suchen", icon: Bookmark },
    { key: "inquiries", label: "Anfragen", icon: MessageSquare },
    { key: "settings", label: "Einstellungen", icon: Settings },
  ];

  return (
    <div className="private-shell">
      <PrivateHero
        eyebrow="— MEIN KONTO"
        title={
          <>
            Willkommen zurück, <span className="private-title-accent">{firstName}.</span>
          </>
        }
        description="Verwalten Sie Ihr Profil, Ihre Suchen und Anfragen an Händler."
        actions={
          <>
            <Link to="/fahrzeuge" className="private-btn private-btn-primary">
              Fahrzeuge entdecken <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/ai" className="private-btn private-btn-ghost">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> AUTOVIA AI fragen
            </Link>
          </>
        }
      />

      <div className="container private-content">
        <div className="private-grid">
          <aside className="private-sidebar">
            <div className="private-card private-reveal">
              <div className="flex items-start gap-4">
                <div className="private-avatar">
                  <span>{initials(user.full_name)}</span>
                  <span className="private-status-dot" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold text-white">{user.full_name}</p>
                  <p className="mt-0.5 truncate text-xs text-[var(--private-muted)]">{user.email}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="private-pill is-steel">{roleLabel(user)}</span>
                    <span className="private-pill is-success">Aktiv</span>
                  </div>
                </div>
              </div>
              <div className="mt-5 border-t border-[var(--private-border)] pt-5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--private-soft)]">Mitglied seit</span>
                  <span className="font-semibold text-white">{formatDate(user.created_at)}</span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--private-soft)]">Profil zu {completion} % vollständig</span>
                  <span className="font-semibold text-[var(--private-accent)]">{completion} %</span>
                </div>
                <div className="private-progress mt-2" role="progressbar" aria-valuenow={completion} aria-valuemin={0} aria-valuemax={100} aria-label="Profilvollständigkeit">
                  <span style={{ width: `${completion}%` }} />
                </div>
                <button type="button" className="private-link mt-3 inline-flex items-center gap-1.5" onClick={() => setTab("settings")}>
                  Profil vervollständigen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav className="private-glass private-nav" aria-label="Kontobereiche">
              {tabs.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  aria-current={tab === item.key ? "page" : undefined}
                  className={cn("private-nav-item", tab === item.key && "is-active")}
                >
                  <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" /> {item.label}
                </button>
              ))}
              <div className="private-nav-divider">
                <Link to="/merkliste" className="private-nav-item">
                  <Heart className="h-4 w-4 shrink-0 text-steel-300" aria-hidden="true" /> Merkliste öffnen
                </Link>
                {user.role === "dealer" && (
                  <Link to="/haendler-portal" className="private-nav-item">
                    <LayoutDashboard className="h-4 w-4 shrink-0 text-steel-300" aria-hidden="true" /> Händlerportal
                  </Link>
                )}
                {user.role === "admin" && (
                  <Link to="/admin" className="private-nav-item">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-steel-300" aria-hidden="true" /> Administration
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/");
                    toast("Sie wurden abgemeldet.");
                  }}
                  className="private-nav-item is-danger"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> Abmelden
                </button>
              </div>
            </nav>
          </aside>

          <div className="private-main">
            {tab === "overview" && (
              <div className="private-stack">
                <div className="private-stats">
                  {stats.map((card, index) => (
                    <button
                      key={card.label}
                      type="button"
                      onClick={card.onClick}
                      className="private-card private-card-hover private-stat private-reveal text-left"
                      style={{ "--reveal-delay": `${index * 60}ms` } as CSSProperties}
                    >
                      <div className="private-stat-top">
                        <span className="private-label">{card.label}</span>
                        <span className="private-stat-icon"><card.icon className="h-4 w-4" aria-hidden="true" /></span>
                      </div>
                      <span className="private-stat-value"><CountUpNumber value={card.value} /></span>
                      <span className="private-stat-hint">{card.hint}</span>
                      <StatBackdrop path={SPARKLINES[index]} />
                    </button>
                  ))}
                </div>

                <section className="private-card private-reveal" style={{ "--reveal-delay": "180ms" } as CSSProperties}>
                  <h2 className="private-section-title">Ihr AUTOVIA-Konto</h2>
                  <p className="private-description mt-2 !text-[13px]">
                    Als registrierter Kunde können Sie Fahrzeuge merken, Suchen speichern und direkt mit Händlern kommunizieren. Ihre Daten werden ausschließlich für diese Funktionen verwendet.
                  </p>
                  <div className="private-info-grid mt-5">
                    <div className="private-info">
                      <p className="private-info-label"><Mail className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" /> E-Mail</p>
                      <span className="private-info-value">{user.email}</span>
                    </div>
                    <div className="private-info">
                      <p className="private-info-label"><CarFront className="h-3.5 w-3.5 text-steel-300" aria-hidden="true" /> Mitglied seit</p>
                      <span className="private-info-value">{formatDate(user.created_at)}</span>
                    </div>
                  </div>
                  <button type="button" className="private-btn private-btn-primary mt-5" onClick={() => setTab("settings")}>
                    Profil bearbeiten
                  </button>
                </section>

                <section className="private-card private-reveal" style={{ "--reveal-delay": "240ms" } as CSSProperties}>
                  <div className="private-section-head">
                    <div>
                      <h2 className="private-section-title">Zuletzt gemerkt</h2>
                      <p className="private-section-note">Ihre neuesten Favoriten auf einen Blick.</p>
                    </div>
                    <Link to="/merkliste" className="private-link">Alle anzeigen →</Link>
                  </div>
                  {favoritesQuery.isLoading ? (
                    <div className="flex gap-4 overflow-hidden">
                      {Array.from({ length: 3 }, (_, index) => (
                        <div key={index} className="private-skeleton h-[260px] w-[232px] shrink-0" />
                      ))}
                    </div>
                  ) : recentFavorites.length > 0 ? (
                    <div className="private-vehicle-strip no-scrollbar">
                      {recentFavorites.map((favorite, index) => (
                        <CompactFavoriteCard key={favorite.id} favorite={favorite} index={index} />
                      ))}
                    </div>
                  ) : (
                    <div className="private-empty">
                      <span className="private-empty-icon"><Heart className="h-6 w-6" aria-hidden="true" /></span>
                      <h3 className="private-empty-title">Noch keine Favoriten</h3>
                      <p className="private-empty-text">Merken Sie Fahrzeuge mit einem Klick auf das Herz – hier finden Sie sie wieder.</p>
                      <Link to="/fahrzeuge" className="private-btn private-btn-primary">Fahrzeuge entdecken <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                  )}
                </section>

                <section className="private-card private-reveal" style={{ "--reveal-delay": "300ms" } as CSSProperties}>
                  <div className="private-section-head">
                    <div>
                      <h2 className="private-section-title">Letzte Anfragen</h2>
                      <p className="private-section-note">Ihr Weg zu den Händlern – direkt und nachvollziehbar.</p>
                    </div>
                    <button type="button" className="private-link" onClick={() => setTab("inquiries")}>Alle Anfragen →</button>
                  </div>
                  {inquiriesQuery.isLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }, (_, index) => <div key={index} className="private-skeleton h-[88px]" />)}
                    </div>
                  ) : recentInquiries.length > 0 ? (
                    <div className="private-timeline">
                      {recentInquiries.map((inquiry) => (
                        <div key={inquiry.id} className="private-timeline-item">
                          <span className="private-timeline-dot" aria-hidden="true" />
                          <div className="private-timeline-body">
                            <div className="private-timeline-top">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-white">{inquiry.vehicle?.title ?? "Fahrzeuganfrage"}</p>
                                <p className="mt-1 truncate text-xs text-[var(--private-muted)]">{inquiry.dealer_name ?? "Händler"} · {formatDate(inquiry.created_at)}</p>
                              </div>
                              <span className={cn("private-pill", inquiryTone(inquiry.status))}>{statusLabel(inquiry.status)}</span>
                            </div>
                            <p className="private-timeline-message line-clamp-2">{inquiry.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="private-empty">
                      <span className="private-empty-icon"><MessageSquare className="h-6 w-6" aria-hidden="true" /></span>
                      <h3 className="private-empty-title">Noch keine Anfragen</h3>
                      <p className="private-empty-text">Stellen Sie eine Anfrage direkt beim Händler Ihres Wunschfahrzeugs.</p>
                      <Link to="/fahrzeuge" className="private-btn private-btn-primary">Fahrzeuge entdecken <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                  )}
                </section>

                <section className="private-card private-reveal" style={{ "--reveal-delay": "360ms" } as CSSProperties}>
                  <div className="private-section-head">
                    <div>
                      <h2 className="private-section-title">Gespeicherte Suchen</h2>
                      <p className="private-section-note">Speichern Sie Filter in der Fahrzeugsuche, um später direkt darauf zurückzukehren.</p>
                    </div>
                    <button type="button" className="private-link" onClick={() => setTab("searches")}>Alle Suchen →</button>
                  </div>
                  {searchesQuery.isLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 2 }, (_, index) => <div key={index} className="private-skeleton h-[72px]" />)}
                    </div>
                  ) : searches.length > 0 ? (
                    <div className="space-y-2">
                      {searches.slice(0, 3).map((search) => (
                        <Link
                          key={search.id}
                          to={`/fahrzeuge?${new URLSearchParams(search.filters ?? {}).toString()}`}
                          className="private-info flex flex-wrap items-center justify-between gap-3 transition hover:border-[var(--private-border-strong)]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{search.name}</p>
                            <p className="mt-1 text-xs text-[var(--private-soft)]">{search.result_count} Ergebnisse · {formatDate(search.created_at)}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-steel-300" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div className="private-empty">
                      <span className="private-empty-icon"><Bookmark className="h-6 w-6" aria-hidden="true" /></span>
                      <h3 className="private-empty-title">Gespeicherte Suchen: 0</h3>
                      <p className="private-empty-text">Noch keine gespeicherte Suche – jetzt anlegen.</p>
                      <Link to="/fahrzeuge" className="private-btn private-btn-primary">Suche anlegen <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    </div>
                  )}
                </section>

                <section className="private-promo private-reveal" style={{ "--reveal-delay": "420ms" } as CSSProperties}>
                  <div className="flex flex-wrap items-center justify-between gap-5">
                    <div className="min-w-0">
                      <p className="private-eyebrow">— AUTOVIA AI</p>
                      <h2 className="private-promo-title">Lassen Sie sich Ihr Traumauto empfehlen</h2>
                      <p className="private-promo-text">Unsere KI findet passende Fahrzeuge aus echten Inseraten – auf Wunsch mit Ihren Merklisten als Orientierung.</p>
                    </div>
                    <Link to="/ai" className="private-btn private-btn-ghost">AUTOVIA AI fragen <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                  </div>
                </section>
              </div>
            )}

            {tab === "searches" && (
              <section className="private-card">
                <div className="border-b border-[var(--private-border)] px-1 pb-4">
                  <h2 className="private-section-title">Gespeicherte Suchen</h2>
                  <p className="private-section-note">Speichern Sie Filter in der Fahrzeugsuche, um später direkt darauf zurückzukehren.</p>
                </div>
                {searchesQuery.isLoading ? (
                  <div className="space-y-2 pt-5">{Array.from({ length: 3 }, (_, i) => <div key={i} className="private-skeleton h-16" />)}</div>
                ) : searches.length > 0 ? (
                  <div className="divide-y divide-[var(--private-border)]">
                    {searches.map((search) => (
                      <div key={search.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">{search.name}</p>
                          <p className="mt-1 text-xs text-[var(--private-soft)]">
                            {Object.keys(search.filters ?? {}).length} Filter · {search.result_count} Ergebnisse · {formatDate(search.created_at)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link to={`/fahrzeuge?${new URLSearchParams(search.filters ?? {}).toString()}`} className="private-btn private-btn-ghost !min-h-9 !px-3 !text-[13px]">
                            Ergebnisse öffnen
                          </Link>
                          <button type="button" className="private-icon-button" onClick={() => deleteSearch.mutate(search.id)} aria-label="Suche löschen">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="private-empty mt-5">
                    <span className="private-empty-icon"><Bookmark className="h-6 w-6" aria-hidden="true" /></span>
                    <h3 className="private-empty-title">Gespeicherte Suchen: 0</h3>
                    <p className="private-empty-text">Noch keine gespeicherte Suche – jetzt anlegen.</p>
                    <Link to="/fahrzeuge" className="private-btn private-btn-primary">Fahrzeuge suchen</Link>
                  </div>
                )}
              </section>
            )}

            {tab === "inquiries" && (
              <section className="private-card">
                <div className="border-b border-[var(--private-border)] px-1 pb-4">
                  <h2 className="private-section-title">Meine Anfragen</h2>
                  <p className="private-section-note">Alle Anfragen, die Sie an Händler gesendet haben.</p>
                </div>
                {inquiriesQuery.isLoading ? (
                  <div className="space-y-2 pt-5">{Array.from({ length: 3 }, (_, i) => <div key={i} className="private-skeleton h-20" />)}</div>
                ) : inquiries.length > 0 ? (
                  <div className="divide-y divide-[var(--private-border)]">
                    {inquiries.map((inquiry) => (
                      <div key={inquiry.id} className="py-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">{inquiry.vehicle?.title ?? "Fahrzeuganfrage"}</p>
                            <p className="mt-0.5 text-xs text-[var(--private-soft)]">{inquiry.dealer_name ?? "Händler"} · {formatDate(inquiry.created_at)}</p>
                          </div>
                          <span className={cn("private-pill", inquiryTone(inquiry.status))}>{statusLabel(inquiry.status)}</span>
                        </div>
                        <p className="private-timeline-message">{inquiry.message}</p>
                        {inquiry.vehicle && (
                          <Link to={`/fahrzeuge/${inquiry.vehicle.id}`} className="private-link mt-2 inline-block">Fahrzeug ansehen</Link>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="private-empty mt-5">
                    <span className="private-empty-icon"><MessageSquare className="h-6 w-6" aria-hidden="true" /></span>
                    <h3 className="private-empty-title">Noch keine Anfragen</h3>
                    <p className="private-empty-text">Sie haben noch keine Anfragen gesendet.</p>
                  </div>
                )}
              </section>
            )}

            {tab === "settings" && (
              <div className="private-stack">
                <form
                  className="private-card private-form space-y-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    profileMutation.mutate();
                  }}
                >
                  <div>
                    <h2 className="private-section-title">Persönliche Angaben</h2>
                    <p className="private-section-note">Diese Daten verwenden wir für Ihre Anfragen an Händler.</p>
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
                      <span className="text-[13px] font-medium">Bevorzugte Kontaktart</span>
                      <select value={profile.preferred_contact} onChange={(e) => setProfile({ ...profile, preferred_contact: e.target.value })} className="h-11 w-full rounded-md border border-[var(--private-border-strong)] bg-[rgba(6,10,18,0.66)] px-3.5 text-sm text-white focus:outline-none">
                        <option value="email">E-Mail</option>
                        <option value="phone">Telefon</option>
                      </select>
                    </label>
                    <label className="flex items-end gap-2.5 pb-3 text-sm">
                      <input type="checkbox" checked={profile.newsletter_opt_in} onChange={(e) => setProfile({ ...profile, newsletter_opt_in: e.target.checked })} className="h-4 w-4 accent-[#6685ab]" />
                      Markt-Updates per E-Mail
                    </label>
                  </div>
                  <button type="submit" className="private-btn private-btn-primary" disabled={profileMutation.isPending}>
                    {profileMutation.isPending ? "Speichern …" : "Änderungen speichern"}
                  </button>
                </form>

                <form
                  className="private-card private-form space-y-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    passwordMutation.mutate();
                  }}
                >
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-steel-300" aria-hidden="true" />
                    <h2 className="private-section-title">Passwort ändern</h2>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input label="Aktuelles Passwort" type="password" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} required />
                    <Input label="Neues Passwort" type="password" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} hint="Mindestens 8 Zeichen mit Buchstaben und Zahlen." required minLength={8} />
                  </div>
                  <button type="submit" className="private-btn private-btn-primary" disabled={passwordMutation.isPending || passwords.new_password.length < 8}>
                    Passwort aktualisieren
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
