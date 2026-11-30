import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PrivateHero({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow: string;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("private-hero", className)}>
      <div className="private-hero-media" aria-hidden="true">
        <img src="/images/cars/car-29.jpg" alt="" className="private-hero-image" />
      </div>
      <div className="container private-hero-inner">
        <div className="private-hero-layout">
          <div className="private-hero-copy private-reveal">
            <p className="private-eyebrow">{eyebrow}</p>
            <h1 className="private-title">{title}</h1>
            <p className="private-description">{description}</p>
          </div>
          {actions && (
            <div className="private-hero-actions private-reveal" style={{ "--reveal-delay": "90ms" } as React.CSSProperties}>
              {actions}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
