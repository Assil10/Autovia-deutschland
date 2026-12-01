import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Sparkles, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { AiBand } from "@/components/home/AiBand";
import { BrandStrip } from "@/components/home/BrandStrip";
import { FeaturedDealers } from "@/components/home/FeaturedDealers";
import { Hero } from "@/components/home/Hero";
import { TrustSection } from "@/components/home/TrustSection";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { VehicleCardSkeleton } from "@/components/ui/Skeleton";
import api, { getApiError } from "@/lib/api";
import type { Dealer, Manufacturer, Page, VehicleCard as VehicleCardType } from "@/lib/types";

export function HomePage() {
  const brandsQuery = useQuery({
    queryKey: ["manufacturers"],
    queryFn: async () => {
      const { data } = await api.get<Manufacturer[]>("/manufacturers");
      return data;
    },
  });

  const featuredQuery = useQuery({
    queryKey: ["vehicles", "featured-home"],
    queryFn: async () => {
      const { data } = await api.get<Page<VehicleCardType>>("/vehicles", {
        params: { featured: true, page_size: 8, sort: "relevance" },
      });
      return data.items;
    },
  });

  const dealersQuery = useQuery({
    queryKey: ["dealers", "featured-home"],
    queryFn: async () => {
      const { data } = await api.get<Dealer[]>("/dealers");
      return data.filter((dealer) => dealer.verification_status === "approved");
    },
  });

  const error = brandsQuery.error || featuredQuery.error || dealersQuery.error;
  const manufacturers = brandsQuery.data ?? [];
  const featured = featuredQuery.data ?? [];
  const dealers = dealersQuery.data ?? [];

  return (
    <>
      <Hero manufacturers={manufacturers} />

      <section className="relative overflow-hidden border-b border-white/10 bg-navy-950 py-16 sm:py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(102,133,171,0.22),transparent_70%)]" />
        <div className="container relative">
          <SectionHeading
            eyebrow="Marken im Überblick"
            title="Finden Sie die Marke, die zu Ihnen passt."
            description="Von deutschen Klassikern bis zu elektrischen Innovationen – wähle aus 20 führenden Herstellern."
            link="/fahrzeuge"
            linkLabel="Alle Fahrzeuge"
            light
            className="mb-8"
          />
          <BrandStrip manufacturers={manufacturers} />
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Empfohlen für Sie"
            title="Ausgewählte Fahrzeuge"
            description="Handverlesene Inserate aus unserem Bestand – mit vollständigen Daten und transparenten Preisen."
            link="/fahrzeuge?sort=relevance"
            linkLabel="Alle Inserate entdecken"
            className="mb-8"
          />

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
              Fahrzeuge konnten nicht geladen werden: {getApiError(error)}. Bitte prüfen Sie, ob das Backend läuft.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredQuery.isLoading
                ? Array.from({ length: 8 }, (_, index) => <VehicleCardSkeleton key={index} />)
                : featured.map((vehicle) => <VehicleCard key={vehicle.id} vehicle={vehicle} />)}
            </div>
          )}

          {!featuredQuery.isLoading && featured.length === 0 && (
            <div className="mt-4 rounded-lg border border-dashed border-silver-500/60 bg-offwhite/80 px-6 py-10 text-center text-sm text-silver-600">
              Aktuell sind keine empfohlenen Fahrzeuge vorhanden.
            </div>
          )}
        </div>
      </section>

      <section className="border-y border-white/10 bg-navy-950 py-16 sm:py-20">
        <div className="container">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
              <p className="label-caps text-steel-300">So funktioniert AUTOVIA</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Drei Schritte zu Ihrem nächsten Auto.
              </h2>
            </div>
            <Link to="/ai" className="inline-flex items-center gap-2 text-sm font-medium text-silver-400 transition hover:text-white">
              Mit AUTOVIA AI suchen <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "Wünsche beschreiben",
                text: "Nutze die KI-Suche oder filtere klassisch nach Marke, Preis, Kraftstoff und Standort.",
              },
              {
                step: "02",
                icon: TrendingUp,
                title: "Fahrzeuge vergleichen",
                text: "Stelle bis zu drei Inserate gegenüber und behalte Preise, Laufleistung und Ausstattung im Blick.",
              },
              {
                step: "03",
                icon: ArrowRight,
                title: "Direkt anfragen",
                text: "Kontaktieren Sie den geprüften Händler und berechnen Sie Ihre monatliche Rate in wenigen Sekunden.",
              },
            ].map((item) => (
              <div key={item.step} className="relative overflow-hidden rounded-lg border border-white/10 bg-navy-900/60 p-6">
                <span className="absolute -right-2 -top-4 font-display text-7xl font-bold text-white/5">{item.step}</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-sm bg-steel/15 text-steel-300">
                  <item.icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-silver-500">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <AiBand />

      <section className="py-16 sm:py-20">
        <div className="container">
          <TrustSection />
        </div>
      </section>

      <section className="section-soft border-t border-silver-500/30 py-16 sm:py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Unsere Partner"
            title="Geprüfte Händler aus ganz Deutschland."
            description="Nur verifizierte Händler dürfen auf AUTOVIA Inserate veröffentlichen."
            link="/haendler"
            linkLabel="Händlerverzeichnis öffnen"
            className="mb-8"
          />
          {dealersQuery.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="h-56 animate-pulse-soft rounded-lg bg-silver-300/50" />
              ))}
            </div>
          ) : (
            <FeaturedDealers dealers={dealers} />
          )}
        </div>
      </section>

      <section className="bg-navy-900 py-16 text-white sm:py-20">
        <div className="container flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="label-caps text-steel-300">Bereit für Ihr nächstes Fahrzeug?</p>
            <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
              Über 500 Fahrzeuge warten auf Sie.
            </h2>
          </div>
          <Link
            to="/fahrzeuge"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-steel px-6 text-sm font-semibold text-white transition hover:bg-steel-600"
          >
            Jetzt Fahrzeuge entdecken <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
