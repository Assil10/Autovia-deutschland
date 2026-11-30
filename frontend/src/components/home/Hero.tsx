import { ArrowRight, PlayCircle, ShieldCheck, Star, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { SearchPanel } from "@/components/home/SearchPanel";
import type { Manufacturer } from "@/lib/types";

export function Hero({ manufacturers }: { manufacturers: Manufacturer[] }) {
  return (
    <section className="relative min-h-[92vh] overflow-hidden bg-midnight">
      <div className="absolute inset-0">
        <img
          src="/images/cars/car-29.jpg"
          alt="Sportlicher Wagen auf einer Bergstraße bei Sonnenuntergang"
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-hero-fade" />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-transparent to-midnight/30" />
      </div>

      <div className="container relative flex min-h-[92vh] flex-col justify-center pb-52 pt-32 sm:pb-56">
        <div className="max-w-3xl animate-fade-up">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-10 bg-steel-300" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-steel-300">
              Der deutsche Premium-Automarkt
            </span>
          </div>

          <h1 className="font-display text-[40px] font-semibold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-[64px]">
            Finden Sie Ihr{" "}
            <br />
            nächstes Fahrzeug.
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-silver-400 sm:text-base">
            Über 500 geprüfte Neu- und Gebrauchtwagen von ausgewählten Händlern.
            Transparente Preise, echte Daten und eine KI, die nur mit tatsächlich
            verfügbaren Fahrzeugen arbeitet.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/fahrzeuge"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-6 text-sm font-semibold text-navy-900 transition hover:bg-silver-300"
            >
              Fahrzeuge entdecken <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/ai"
              className="inline-flex h-12 items-center gap-2 rounded-md border border-white/25 px-6 text-sm font-medium text-white backdrop-blur transition hover:border-white hover:bg-white/10"
            >
              <PlayCircle className="h-4 w-4" /> AUTOVIA AI fragen
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex -space-x-2">
                {["/images/brands/bmw.svg", "/images/brands/mercedes.svg", "/images/brands/audi.svg"].map((logo) => (
                  <span key={logo} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 p-1.5 backdrop-blur">
                    <img src={logo} alt="" className="h-full w-full object-contain" />
                  </span>
                ))}
              </span>
              <div className="text-xs">
                <p className="font-semibold text-white">20 Marken</p>
                <p className="text-silver-500">von BMW bis Tesla</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-white">4,8 / 5</span>
              <span className="text-silver-500">Händlerbewertungen</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <ShieldCheck className="h-4 w-4 text-steel-300" />
              <span className="font-semibold text-white">Geprüfte Händler</span>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 pb-8 sm:pb-10">
        <div className="container">
          <div className="mb-3 flex items-center justify-between text-white">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-silver-400">Schnellsuche</p>
            <p className="hidden items-center gap-1.5 text-[11px] text-silver-400 sm:flex">
              <TrendingUp className="h-3.5 w-3.5 text-steel-300" /> 128 neue Inserate diese Woche
            </p>
          </div>
          <SearchPanel manufacturers={manufacturers} />
        </div>
      </div>
    </section>
  );
}
