import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden border-b border-white/10 bg-shell text-white",
        className,
      )}
    >
      <div className="mini-hero-media" aria-hidden="true">
        <img src="/images/cars/car-29.jpg" alt="" className="mini-hero-image" loading="eager" />
        <div className="mini-hero-overlay absolute inset-0" />
      </div>

      <div className="container relative py-14 sm:py-20">
        {eyebrow && (
          <p className="mb-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-steel-300">
            <span className="h-px w-8 bg-steel-300/70" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-3xl font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.9rem] lg:leading-[1.08]">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-silver-400 sm:text-[15px]">
            {description}
          </p>
        )}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
