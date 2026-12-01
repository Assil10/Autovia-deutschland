import { GitCompareArrows } from "lucide-react";
import { useCompare } from "@/contexts/CompareContext";
import { useToast } from "@/contexts/ToastContext";
import { cn } from "@/lib/utils";

export function CompareButton({
  vehicleId,
  className,
  label = false,
}: {
  vehicleId: string;
  className?: string;
  label?: boolean;
}) {
  const { has, add, remove } = useCompare();
  const { toast } = useToast();
  const active = has(vehicleId);

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (active) {
      remove(vehicleId);
      toast("Aus dem Vergleich entfernt.");
      return;
    }
    const result = add(vehicleId);
    if (!result.ok) {
      toast(result.reason ?? "Vergleich nicht möglich.", "error");
    } else {
      toast("Zum Fahrzeugvergleich hinzugefügt.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition",
        label ? "h-9" : "h-8 w-8",
        active
          ? "border-steel bg-steel/10 text-steel-700"
          : "border-silver-500/60 bg-white/90 text-navy-700 hover:border-steel hover:text-steel-700",
        className,
      )}
      aria-label={active ? "Aus Vergleich entfernen" : "Vergleichen"}
      title={active ? "Aus Vergleich entfernen" : "Vergleichen"}
    >
      <GitCompareArrows className="h-3.5 w-3.5" />
      {label && (active ? "Im Vergleich" : "Vergleichen")}
    </button>
  );
}
