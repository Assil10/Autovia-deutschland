import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link to="/" className={cn("group inline-flex items-center gap-2.5", className)} aria-label="AUTOVIA Startseite">
      <span
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-sm border",
          light ? "border-white/25 bg-white/10" : "border-navy-900/15 bg-navy-900",
        )}
      >
        <svg viewBox="0 0 32 32" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
          <path d="M6 23 14 7h4l8 16h-4.2l-1.6-3.4h-8.4L10.2 23H6Zm6.2-6.6h5.6L15 10.6l-2.8 5.8Z" fill={light ? "#D5DCE5" : "#FFFFFF"} />
          <path d="M6 26h20" stroke="#6685AB" strokeWidth="1.6" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-[17px] font-extrabold tracking-[0.18em]", light ? "text-white" : "text-navy-900")}>
          AUTOVIA
        </span>
        <span className={cn("mt-1 text-[8px] font-medium uppercase tracking-[0.28em]", light ? "text-steel-300" : "text-silver-600")}>
          Automarkt Deutschland
        </span>
      </span>
    </Link>
  );
}
