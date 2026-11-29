import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const priceFormatter = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("de-DE");

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatKm(value: number): string {
  return `${numberFormatter.format(value)} km`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "–";
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function conditionLabel(condition: string): string {
  return condition === "new" ? "Neuwagen" : "Gebrauchtwagen";
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: "Entwurf",
    published: "Veröffentlicht",
    reserved: "Reserviert",
    sold: "Verkauft",
    archived: "Archiviert",
    new: "Neu",
    read: "Gelesen",
    responded: "Beantwortet",
    closed: "Geschlossen",
    pending: "In Prüfung",
    approved: "Freigegeben",
    rejected: "Abgelehnt",
    open: "Offen",
    resolved: "Erledigt",
    dismissed: "Verworfen",
  };
  return labels[status] ?? status;
}

export function statusTone(status: string): string {
  switch (status) {
    case "published":
    case "approved":
    case "responded":
    case "resolved":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "reserved":
    case "pending":
    case "read":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "sold":
    case "closed":
      return "bg-navy-800/10 text-navy-700 border-navy-700/20";
    case "draft":
    case "new":
      return "bg-steel/10 text-steel-700 border-steel/25";
    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-silver-200 text-navy-700 border-silver-500/50";
  }
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function debounce<T extends (...args: never[]) => void>(
  fn: T,
  delay = 350,
) {
  let timer: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function formatPower(ps: number, kw: number): string {
  return `${ps} PS (${kw} kW)`;
}

export function consumptionLabel(fuel: string, value: number | null): string {
  if (value === null) return "–";
  return fuel === "Elektro" ? `${value} kWh/100 km` : `${value} l/100 km`;
}

export const NAV_ITEMS = [
  { label: "Startseite", to: "/" },
  { label: "Fahrzeuge", to: "/fahrzeuge" },
  { label: "Händler", to: "/haendler" },
  { label: "Fahrzeugvergleich", to: "/vergleich" },
  { label: "Finanzierung", to: "/finanzierung" },
  { label: "AUTOVIA AI", to: "/ai" },
];

export const FUEL_ICON_LABEL: Record<string, string> = {
  Benzin: "Benzin",
  Diesel: "Diesel",
  Elektro: "Elektro",
  Hybrid: "Hybrid",
  "Plug-in-Hybrid": "Plug-in",
  Gas: "Gas",
};
