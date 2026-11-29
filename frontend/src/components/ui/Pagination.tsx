import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;

  const candidates = new Set<number>([1, pages, page, page - 1, page + 1]);
  const visible = Array.from(candidates)
    .filter((value) => value >= 1 && value <= pages)
    .sort((a, b) => a - b);

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Seiten">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="flex h-9 w-9 items-center justify-center rounded-md border border-silver-500/50 bg-white text-navy-700 transition hover:border-navy-900/30 disabled:opacity-40"
        aria-label="Vorherige Seite"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {visible.map((value, index) => {
        const previous = visible[index - 1];
        const gap = previous !== undefined && value - previous > 1;
        return (
          <span key={value} className="flex items-center gap-1.5">
            {gap && <span className="px-1 text-silver-600">…</span>}
            <button
              type="button"
              onClick={() => onChange(value)}
              aria-current={value === page ? "page" : undefined}
              className={cn(
                "h-9 min-w-9 rounded-md border px-2 text-sm font-medium transition",
                value === page
                  ? "border-navy-900 bg-navy-900 text-white"
                  : "border-silver-500/50 bg-white text-navy-700 hover:border-navy-900/30",
              )}
            >
              {value}
            </button>
          </span>
        );
      })}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="flex h-9 w-9 items-center justify-center rounded-md border border-silver-500/50 bg-white text-navy-700 transition hover:border-navy-900/30 disabled:opacity-40"
        aria-label="Nächste Seite"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
