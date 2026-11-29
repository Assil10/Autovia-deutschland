import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "steel" | "dark" | "success" | "warning" | "danger" | "outline";

const tones: Record<Tone, string> = {
  neutral: "bg-silver-200 text-navy-800 border-silver-500/40",
  steel: "bg-steel/10 text-steel-700 border-steel/25",
  dark: "bg-navy-900 text-white border-navy-900",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  outline: "bg-transparent text-navy-700 border-navy-900/15",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
