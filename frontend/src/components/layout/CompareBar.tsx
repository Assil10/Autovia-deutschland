import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useCompare } from "@/contexts/CompareContext";

export function CompareBar() {
  const { count, clear } = useCompare();
  if (count === 0) return null;

  return (
    <div className="global-compare-bar fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-navy-900/95 text-white shadow-[0_-10px_30px_-20px_rgba(0,0,0,0.8)] backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-steel/20 text-steel-300">
            <GitCompareArrows className="h-4.5 w-4.5" />
          </span>
          <div className="text-sm">
            <p className="font-medium">{count} {count === 1 ? "Fahrzeug" : "Fahrzeuge"} im Vergleich</p>
            <p className="text-xs text-silver-500">Bis zu drei Fahrzeuge vergleichen</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clear}
            className="flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs text-silver-400 transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-3.5 w-3.5" /> Leeren
          </button>
          <Link
            to="/vergleich"
            className="flex h-10 items-center gap-2 rounded-md bg-steel px-4 text-sm font-medium text-white transition hover:bg-steel-600"
          >
            Vergleich öffnen <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
