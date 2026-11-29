import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/lib/api";
import type { Manufacturer, ModelBrief } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRICE_OPTIONS = [
  { value: "", label: "Beliebiges Budget" },
  { value: "10000", label: "bis 10.000 €" },
  { value: "15000", label: "bis 15.000 €" },
  { value: "20000", label: "bis 20.000 €" },
  { value: "25000", label: "bis 25.000 €" },
  { value: "35000", label: "bis 35.000 €" },
  { value: "50000", label: "bis 50.000 €" },
  { value: "75000", label: "bis 75.000 €" },
  { value: "100000", label: "bis 100.000 €" },
];

export function SearchPanel({ manufacturers }: { manufacturers: Manufacturer[] }) {
  const navigate = useNavigate();
  const [condition, setCondition] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [priceMax, setPriceMax] = useState("");

  const { data: models = [] } = useQuery({
    queryKey: ["models", manufacturer],
    queryFn: async () => {
      const { data } = await api.get<ModelBrief[]>("/models", {
        params: manufacturer ? { manufacturer } : {},
      });
      return data;
    },
    enabled: Boolean(manufacturer),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (condition) params.set("condition", condition);
    if (manufacturer) params.set("manufacturer", manufacturer);
    if (model) params.set("model", model);
    if (priceMax) params.set("price_max", priceMax);
    navigate(`/fahrzeuge${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-lg border border-white/20 bg-white/97 p-4 shadow-lift backdrop-blur sm:p-5"
    >
      <div className="mb-4 flex gap-1 border-b border-silver-300">
        {[
          { value: "", label: "Alle Fahrzeuge" },
          { value: "new", label: "Neuwagen" },
          { value: "used", label: "Gebrauchtwagen" },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setCondition(tab.value)}
            className={cn(
              "relative px-3 pb-3 pt-1 text-[13px] font-medium transition",
              condition === tab.value ? "text-navy-900" : "text-silver-600 hover:text-navy-700",
            )}
          >
            {tab.label}
            {condition === tab.value && <span className="absolute inset-x-2 bottom-0 h-0.5 bg-steel" />}
          </button>
        ))}
      </div>

      <div className="grid gap-2.5 md:grid-cols-[1.2fr_1fr_1fr_auto]">
        <label className="block">
          <span className="sr-only">Marke</span>
          <select
            value={manufacturer}
            onChange={(event) => {
              setManufacturer(event.target.value);
              setModel("");
            }}
            className="h-12 w-full rounded-md border border-silver-500/60 bg-light px-3.5 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
          >
            <option value="">Alle Marken</option>
            {manufacturers.map((brand) => (
              <option key={brand.id} value={brand.slug}>{brand.name}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Modell</span>
          <select
            value={model}
            onChange={(event) => setModel(event.target.value)}
            disabled={!manufacturer}
            className="h-12 w-full rounded-md border border-silver-500/60 bg-light px-3.5 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20 disabled:text-silver-600"
          >
            <option value="">{manufacturer ? "Alle Modelle" : "Marke wählen"}</option>
            {models.map((item) => (
              <option key={item.id} value={item.slug}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Preis</span>
          <select
            value={priceMax}
            onChange={(event) => setPriceMax(event.target.value)}
            className="h-12 w-full rounded-md border border-silver-500/60 bg-light px-3.5 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
          >
            {PRICE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="flex h-12 items-center justify-center gap-2 rounded-md bg-navy-900 px-6 text-sm font-semibold text-white transition hover:bg-steel-700"
        >
          <Search className="h-4 w-4" /> Suchen
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-silver-600">
        <span>Beliebt:</span>
        {["BMW", "Mercedes-Benz", "Audi", "Volkswagen", "Porsche", "Tesla"].map((brand) => (
          <button
            key={brand}
            type="button"
            onClick={() => {
              const slug = brand.toLowerCase().replace("-benz", "");
              navigate(`/fahrzeuge?manufacturer=${slug}`);
            }}
            className="transition hover:text-steel-700"
          >
            {brand}
          </button>
        ))}
      </div>
    </form>
  );
}
