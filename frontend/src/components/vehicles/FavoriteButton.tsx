import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import api, { getApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  vehicleId,
  initialFavorite = false,
  className,
  size = "md",
}: {
  vehicleId: string;
  initialFavorite?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pop, setPop] = useState(false);
  const timerRef = useRef<number | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      if (favorite) {
        await api.delete(`/favorites/${vehicleId}`);
        return false;
      }
      await api.post("/favorites", { vehicle_id: vehicleId });
      return true;
    },
    onSuccess: (next) => {
      setFavorite(next);
      toast(next ? "Fahrzeug zur Merkliste hinzugefügt." : "Fahrzeug aus der Merkliste entfernt.");
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      queryClient.invalidateQueries({ queryKey: ["vehicle", vehicleId] });
    },
    onError: (error) => {
      setFavorite(favorite);
      toast(getApiError(error), "error");
    },
  });

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      toast("Bitte melden Sie sich an, um Fahrzeuge zu merken.", "info");
      navigate(`/anmelden?weiter=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    setFavorite((value) => !value);
    setPop(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setPop(false), 420);
    mutation.mutate();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={mutation.isPending}
      aria-label={favorite ? "Von Merkliste entfernen" : "Zur Merkliste hinzufügen"}
      aria-pressed={favorite}
      className={cn(
        "flex items-center justify-center rounded-full border backdrop-blur transition",
        size === "md" ? "h-9 w-9" : "h-8 w-8",
        favorite
          ? "border-red-200 bg-white text-red-500"
          : "border-white/25 bg-midnight/35 text-white hover:bg-white hover:text-navy-900",
        className,
      )}
    >
      <Heart
        className={cn(
          size === "md" ? "h-4 w-4" : "h-3.5 w-3.5",
          favorite && "fill-current",
          pop && "heart-pop",
        )}
      />
    </button>
  );
}
