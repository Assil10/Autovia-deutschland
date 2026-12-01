import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { FilterOptions } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

type SetParam = (key: string, value: string | null) => void;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-silver-300 py-5 last:border-b-0">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-800">{title}</h3>
      {children}
    </div>
  );
}

function CheckRow({
  label,
  checked,
  onChange,
  count,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  count?: number;
}) {
  return (
    <label className="group flex cursor-pointer items-center gap-2.5 py-1.5 text-[13px] text-navy-800">
      <span
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded-[3px] border transition",
          checked ? "border-navy-900 bg-navy-900 text-white" : "border-silver-500 bg-white group-hover:border-steel",
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="m2.5 6 2.3 2.3L9.5 3.5" />
          </svg>
        )}
      </span>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-[11px] text-silver-600">{count}</span>}
    </label>
  );
}

function NumberFilter({
  label,
  paramKey,
  values,
  setParam,
  placeholder,
  suffix,
}: {
  label: string;
  paramKey: string;
  values: URLSearchParams;
  setParam: SetParam;
  placeholder?: string;
  suffix?: string;
}) {
  const [value, setValue] = useState(values.get(paramKey) ?? "");

  useEffect(() => {
    setValue(values.get(paramKey) ?? "");
  }, [values, paramKey]);

  const commit = () => {
    const raw = value.replace(/[^\d]/g, "");
    setParam(paramKey, raw ? String(Number(raw)) : null);
  };

  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-silver-600">{label}</span>
      <div className="relative">
        <input
          inputMode="numeric"
          value={value}
          placeholder={placeholder}
          onChange={(event) => setValue(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit();
            }
          }}
          className="h-10 w-full rounded-md border border-silver-500/70 bg-white px-3 pr-12 text-sm text-navy-900 placeholder:text-silver-600 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
        />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-silver-600">{suffix}</span>}
      </div>
    </label>
  );
}

export function FilterSidebar({
  options,
  values,
  setParam,
  reset,
  resultCount,
  className,
}: {
  options?: FilterOptions;
  values: URLSearchParams;
  setParam: SetParam;
  reset: () => void;
  resultCount?: number;
  className?: string;
}) {
  const selected = (key: string) => (values.get(key) ?? "").split(",").filter(Boolean);
  const toggle = (key: string, value: string) => {
    const current = selected(key);
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    setParam(key, next.length ? next.join(",") : null);
  };
  const [brandQuery, setBrandQuery] = useState("");

  const manufacturers = (options?.manufacturers ?? []).filter((brand) =>
    brand.name.toLowerCase().includes(brandQuery.toLowerCase()),
  );
  const condition = values.get("condition") ?? "";
  const activeFilterCount =
    ["manufacturer", "fuel_type", "transmission", "body_type", "condition", "city", "postal_code", "price_min", "price_max", "mileage_max", "year_min", "year_max"].filter(
      (key) => values.get(key),
    ).length;

  return (
    <aside className={cn("rounded-lg border border-silver-500/35 bg-white", className)}>
      <div className="flex items-center justify-between border-b border-silver-300 px-5 py-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-steel" />
          <span className="text-sm font-semibold text-navy-900">Filter</span>
          {activeFilterCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-navy-900 px-1.5 text-[10px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-silver-600 transition hover:text-navy-900"
        >
          <RotateCcw className="h-3 w-3" /> Zurücksetzen
        </button>
      </div>

      <div className="px-5">
        <Section title="Fahrzeugtyp">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { value: "", label: "Alle" },
              { value: "new", label: "Neu" },
              { value: "used", label: "Gebraucht" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setParam("condition", option.value || null)}
                className={cn(
                  "h-9 rounded-md border text-xs font-medium transition",
                  condition === option.value
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-silver-500/60 bg-white text-navy-700 hover:border-steel",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Marke">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-silver-600" />
            <input
              value={brandQuery}
              onChange={(event) => setBrandQuery(event.target.value)}
              placeholder="Marke suchen"
              className="h-9 w-full rounded-md border border-silver-500/60 bg-light pl-9 pr-3 text-xs text-navy-900 placeholder:text-silver-600 focus:border-steel focus:outline-none"
            />
          </div>
          <div className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
            {manufacturers.map((brand) => (
              <label key={brand.id} className="group flex cursor-pointer items-center gap-2.5 py-1.5 text-[13px] text-navy-800">
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-[3px] border transition",
                    selected("manufacturer").includes(brand.slug) ? "border-navy-900 bg-navy-900 text-white" : "border-silver-500 bg-white group-hover:border-steel",
                  )}
                >
                  {selected("manufacturer").includes(brand.slug) && (
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m2.5 6 2.3 2.3L9.5 3.5" />
                    </svg>
                  )}
                </span>
                <input
                  type="checkbox"
                  checked={selected("manufacturer").includes(brand.slug)}
                  onChange={() => toggle("manufacturer", brand.slug)}
                  className="sr-only"
                />
                {brand.logo_url && (
                  <img src={brand.logo_url} alt="" className="h-4 w-4 object-contain" />
                )}
                <span className="flex-1">{brand.name}</span>
                <span className="text-[11px] text-silver-600">{brand.vehicle_count}</span>
              </label>
            ))}
            {manufacturers.length === 0 && <p className="py-2 text-xs text-silver-600">Keine Marke gefunden.</p>}
          </div>
        </Section>

        <Section title="Preis">
          <div className="grid grid-cols-2 gap-2">
            <NumberFilter label="von" paramKey="price_min" values={values} setParam={setParam} placeholder="0" suffix="€" />
            <NumberFilter label="bis" paramKey="price_max" values={values} setParam={setParam} placeholder={options ? String(options.price_max) : "100000"} suffix="€" />
          </div>
          {options && (
            <p className="mt-2 text-[11px] text-silver-600">
              Marktpreise von {formatPrice(options.price_min)} bis {formatPrice(options.price_max)}
            </p>
          )}
        </Section>

        <Section title="Laufleistung">
          <NumberFilter label="Maximal" paramKey="mileage_max" values={values} setParam={setParam} placeholder="z. B. 120000" suffix="km" />
        </Section>

        <Section title="Erstzulassung">
          <div className="grid grid-cols-2 gap-2">
            <NumberFilter label="ab Jahr" paramKey="year_min" values={values} setParam={setParam} placeholder="2018" />
            <NumberFilter label="bis Jahr" paramKey="year_max" values={values} setParam={setParam} placeholder="2026" />
          </div>
        </Section>

        <Section title="Kraftstoff">
          <div className="space-y-0.5">
            {(options?.fuel_types ?? ["Benzin", "Diesel", "Elektro", "Hybrid", "Plug-in-Hybrid", "Gas"]).map((fuel) => (
              <CheckRow key={fuel} label={fuel} checked={selected("fuel_type").includes(fuel)} onChange={() => toggle("fuel_type", fuel)} />
            ))}
          </div>
        </Section>

        <Section title="Getriebe">
          <div className="space-y-0.5">
            {(options?.transmissions ?? ["Automatik", "Schaltgetriebe", "Halbautomatik"]).map((item) => (
              <CheckRow key={item} label={item} checked={selected("transmission").includes(item)} onChange={() => toggle("transmission", item)} />
            ))}
          </div>
        </Section>

        <Section title="Karosserie">
          <div className="space-y-0.5">
            {(options?.body_types ?? []).map((item) => (
              <CheckRow key={item} label={item} checked={selected("body_type").includes(item)} onChange={() => toggle("body_type", item)} />
            ))}
          </div>
        </Section>

        <Section title="Standort">
          <label className="block">
            <span className="mb-1.5 block text-xs text-silver-600">Stadt</span>
            <select
              value={values.get("city") ?? ""}
              onChange={(event) => setParam("city", event.target.value || null)}
              className="h-10 w-full rounded-md border border-silver-500/70 bg-white px-3 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
            >
              <option value="">Alle Städte</option>
              {(options?.cities ?? []).map((city) => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1.5 block text-xs text-silver-600">PLZ</span>
              <input
                value={values.get("postal_code") ?? ""}
                onChange={(event) => setParam("postal_code", event.target.value.replace(/[^\d]/g, "") || null)}
                placeholder="10115"
                maxLength={5}
                className="h-10 w-full rounded-md border border-silver-500/70 bg-white px-3 text-sm text-navy-900 placeholder:text-silver-600 focus:border-steel focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs text-silver-600">Umkreis</span>
              <select
                value={values.get("radius_km") ?? ""}
                onChange={(event) => setParam("radius_km", event.target.value || null)}
                className="h-10 w-full rounded-md border border-silver-500/70 bg-white px-3 text-sm text-navy-900 focus:border-steel focus:outline-none"
              >
                <option value="">Beliebig</option>
                {[10, 25, 50, 100, 200].map((radius) => (
                  <option key={radius} value={radius}>{radius} km</option>
                ))}
              </select>
            </label>
          </div>
        </Section>
      </div>

      {resultCount !== undefined && (
        <div className="border-t border-silver-300 p-4">
          <Button variant="dark" className="w-full" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            {resultCount} Fahrzeuge anzeigen
          </Button>
        </div>
      )}
    </aside>
  );
}
