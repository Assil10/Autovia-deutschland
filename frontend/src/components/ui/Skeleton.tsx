import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse-soft rounded-md bg-silver-300/70", className)} />;
}

export function VehicleCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-silver-500/30 bg-white">
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-6 w-1/3" />
      </div>
    </div>
  );
}
