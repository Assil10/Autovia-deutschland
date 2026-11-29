import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { VehicleCardSkeleton } from "@/components/ui/Skeleton";
import api, { getApiError } from "@/lib/api";
import type { Favorite } from "@/lib/types";

export function FavoritesPage() {
  const { data: favorites = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const { data } = await api.get<Favorite[]>("/favorites");
      return data;
    },
  });

  return (
    <>
      <PageHeader
        eyebrow="Mein Bereich"
        title="Ihre Merkliste."
        description="Alle Fahrzeuge, die Sie sich gemerkt haben, auf einen Blick – jederzeit vergleichbar und direkt anfragbar."
      />
      <div className="container py-10">
        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => <VehicleCardSkeleton key={index} />)}
          </div>
        ) : isError ? (
          <EmptyState title="Merkliste nicht verfügbar" description={getApiError(error)} action={<Button onClick={() => refetch()}>Erneut versuchen</Button>} />
        ) : favorites.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Ihre Merkliste ist leer"
            description="Klicken Sie bei einem Fahrzeug auf das Herz, um es hier zu speichern."
            action={<Link to="/fahrzeuge"><Button>Fahrzeuge entdecken</Button></Link>}
          />
        ) : (
          <>
            <p className="mb-5 text-sm text-silver-600">{favorites.length} {favorites.length === 1 ? "Fahrzeug" : "Fahrzeuge"} gespeichert</p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {favorites.map((favorite) => (
                <VehicleCard key={favorite.id} vehicle={favorite.vehicle} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
