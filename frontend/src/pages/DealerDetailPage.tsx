import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Clock, Mail, MapPin, Phone, ShieldCheck, Star } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";
import type { Dealer, VehicleCard as VehicleCardType } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export function DealerDetailPage() {
  const { slug } = useParams();
  const dealerQuery = useQuery({
    queryKey: ["dealer", slug],
    queryFn: async () => {
      const { data } = await api.get<Dealer>(`/dealers/${slug}`);
      return data;
    },
    enabled: Boolean(slug),
  });

  const vehiclesQuery = useQuery({
    queryKey: ["dealer-vehicles", slug],
    queryFn: async () => {
      const { data } = await api.get<{ items: VehicleCardType[] }>(`/dealers/${slug}/vehicles`);
      return data.items;
    },
    enabled: Boolean(slug),
  });

  if (dealerQuery.isLoading) {
    return <div className="container h-96 animate-pulse-soft rounded-lg bg-silver-300/60" />;
  }

  if (dealerQuery.isError || !dealerQuery.data) {
    return (
      <div className="container py-16">
        <EmptyState
          title="Händler nicht gefunden"
          description="Dieses Händlerprofil ist nicht verfügbar."
          action={<Link to="/haendler"><Button>Zurück zum Händlerverzeichnis</Button></Link>}
        />
      </div>
    );
  }

  const dealer = dealerQuery.data;
  const vehicles = vehiclesQuery.data ?? [];

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-shell text-white">
        <div className="mini-hero-media" aria-hidden="true">
          <img src="/images/cars/car-29.jpg" alt="" className="mini-hero-image" />
          <div className="mini-hero-overlay absolute inset-0" />
        </div>
        <div className="container relative py-12 sm:py-16">
          <Link to="/haendler" className="inline-flex items-center gap-1.5 text-xs text-silver-400 transition hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Alle Händler
          </Link>
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex h-20 w-40 items-center justify-start overflow-hidden rounded-md bg-white px-4">
                {dealer.logo_url ? (
                  <img src={dealer.logo_url} alt={dealer.name} className="max-h-12 max-w-full object-contain" />
                ) : (
                  <span className="font-display text-lg font-bold text-navy-900">{dealer.name}</span>
                )}
              </div>
              <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight">{dealer.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-silver-400">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-steel-300" /> {dealer.street}, {dealer.postal_code} {dealer.city}</span>
                <span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {dealer.rating.toFixed(1)} ({dealer.review_count} Bewertungen)</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Verifizierter Partner</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${dealer.phone ?? ""}`} className="inline-flex h-11 items-center gap-2 rounded-md bg-steel px-5 text-sm font-semibold text-white transition hover:bg-steel-600">
                <Phone className="h-4 w-4" /> Anrufen
              </a>
              <a href={`mailto:${dealer.email ?? ""}`} className="inline-flex h-11 items-center gap-2 rounded-md border border-white/25 px-5 text-sm font-medium text-white transition hover:border-white hover:bg-white/10">
                <Mail className="h-4 w-4" /> E-Mail senden
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="container grid gap-8 py-10 lg:grid-cols-[1fr_320px]">
        <div>
          <h2 className="font-display text-xl font-semibold text-navy-900">Fahrzeuge dieses Händlers</h2>
          <p className="mt-1 text-sm text-silver-600">{formatNumber(vehicles.length) === "0" ? "Aktuell keine Inserate" : `${formatNumber(vehicles.length)} aktuelle Inserate`}</p>
          {vehiclesQuery.isLoading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-80 animate-pulse-soft rounded-lg bg-silver-300/60" />)}
            </div>
          ) : vehicles.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {vehicles.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}
            </div>
          ) : (
            <EmptyState className="mt-6" title="Keine Inserate vorhanden" description="Dieser Händler hat aktuell keine veröffentlichten Fahrzeuge." />
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="surface p-5">
            <h3 className="font-display text-base font-semibold text-navy-900">Über uns</h3>
            <p className="mt-3 text-sm leading-relaxed text-silver-600">{dealer.description}</p>
          </div>
          <div className="surface p-5">
            <h3 className="font-display text-base font-semibold text-navy-900">Kontakt & Öffnungszeiten</h3>
            <div className="mt-4 space-y-3 text-sm text-silver-600">
              <p className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-steel" /> {dealer.street}<br />{dealer.postal_code} {dealer.city}</p>
              {dealer.phone && <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 shrink-0 text-steel" /> {dealer.phone}</p>}
              {dealer.email && <p className="flex items-center gap-2.5"><Mail className="h-4 w-4 shrink-0 text-steel" /> {dealer.email}</p>}
              {dealer.website && (
                <p className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-steel" />
                  <a href={dealer.website} target="_blank" rel="noopener noreferrer" className="truncate text-steel-700 underline underline-offset-2">Webseite besuchen</a>
                </p>
              )}
            </div>
            {Object.keys(dealer.opening_hours ?? {}).length > 0 && (
              <div className="mt-4 space-y-2 border-t border-silver-300 pt-4 text-xs">
                {Object.entries(dealer.opening_hours).map(([day, hours]) => (
                  <div key={day} className="flex justify-between gap-3">
                    <span className="capitalize text-silver-600">{day}</span>
                    <span className="font-medium text-navy-800">{hours}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
