import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import type { VehicleImage as VehicleImageType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ImageGallery({
  images,
  title,
  className,
}: {
  images: VehicleImageType[];
  title: string;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  const safeImages = images.length ? images : [{ id: "fallback", url: "", alt: title, sort_order: 0, is_primary: true, is_illustrative: true }];
  const current = safeImages[Math.min(active, safeImages.length - 1)];
  const isIllustrative = safeImages.every((image) => image.is_illustrative);

  const go = (direction: number) => {
    setActive((value) => (value + direction + safeImages.length) % safeImages.length);
  };

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, safeImages.length]);

  return (
    <div className={cn("space-y-3", className)}>
      <div className="group relative overflow-hidden rounded-lg border border-silver-500/30 bg-navy-900">
        <button type="button" onClick={() => setLightbox(true)} className="block w-full cursor-zoom-in" aria-label="Galerie im Vollbild öffnen">
          <VehicleImage
            src={current.url}
            alt={current.alt ?? title}
            className="aspect-[16/10] w-full"
            imgClassName="transition duration-500 group-hover:scale-[1.01]"
          />
        </button>

        <div className="pointer-events-none absolute left-4 top-4 flex flex-col items-start gap-2">
          {isIllustrative && <Badge tone="dark" className="bg-midnight/75 backdrop-blur">Symbolbild</Badge>}
        </div>

        <button
          type="button"
          onClick={() => setLightbox(true)}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-midnight/50 text-white backdrop-blur transition hover:bg-white hover:text-navy-900"
          aria-label="Vollbild"
        >
          <Expand className="h-4 w-4" />
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-midnight/45 text-white opacity-0 backdrop-blur transition hover:bg-white hover:text-navy-900 group-hover:opacity-100"
              aria-label="Vorheriges Bild"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-midnight/45 text-white opacity-0 backdrop-blur transition hover:bg-white hover:text-navy-900 group-hover:opacity-100"
              aria-label="Nächstes Bild"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="absolute bottom-4 right-4 rounded-sm bg-midnight/70 px-2 py-1 text-[11px] font-medium text-white backdrop-blur">
              {active + 1} / {safeImages.length}
            </span>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
          {safeImages.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              className={cn(
                "overflow-hidden rounded-md border-2 transition",
                index === active ? "border-steel" : "border-transparent opacity-70 hover:opacity-100",
              )}
              aria-label={`Bild ${index + 1} anzeigen`}
            >
              <VehicleImage src={image.url} alt={image.alt ?? title} className="aspect-[4/3]" />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[95] flex flex-col bg-midnight/97" role="dialog" aria-modal="true" aria-label="Bildergalerie">
          <div className="flex items-center justify-between px-4 py-4 text-white sm:px-8">
            <p className="text-sm font-medium">{title}</p>
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white hover:text-navy-900"
              aria-label="Galerie schließen"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-3 pb-6 sm:px-16">
            <img src={current.url} alt={current.alt ?? title} className="max-h-full max-w-full object-contain" />
            {safeImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  className="absolute left-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-navy-900 sm:left-6"
                  aria-label="Vorheriges Bild"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="absolute right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white hover:text-navy-900 sm:right-6"
                  aria-label="Nächstes Bild"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 pb-5">
            {safeImages.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setActive(index)}
                className={cn("h-1.5 rounded-full transition-all", index === active ? "w-8 bg-white" : "w-3 bg-white/35 hover:bg-white/60")}
                aria-label={`Bild ${index + 1}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
