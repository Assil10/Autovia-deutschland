import { CarFront } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function VehicleImage({
  src,
  alt,
  className,
  imgClassName,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-navy-800 via-navy-700 to-navy-900 text-steel-300",
          className,
        )}
        aria-label={alt}
        role="img"
      >
        <CarFront className="h-10 w-10 opacity-60" />
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-silver-200", className)}>
      {!loaded && (
        <div
          className="absolute inset-0 animate-pulse bg-gradient-to-r from-silver-200 via-silver-300 to-silver-200"
          aria-hidden="true"
        />
      )}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName,
        )}
      />
    </div>
  );
}
