import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  link,
  linkLabel = "Alle ansehen",
  light = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  link?: string;
  linkLabel?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-2xl">
        {eyebrow && (
          <p className={cn("mb-2 text-[11px] font-semibold uppercase tracking-[0.22em]", light ? "text-steel-300" : "text-steel")}>
            {eyebrow}
          </p>
        )}
        <h2 className={cn("font-display text-2xl font-semibold tracking-tight sm:text-3xl", light ? "text-white" : "text-navy-900")}>
          {title}
        </h2>
        {description && (
          <p className={cn("mt-2 text-sm leading-relaxed sm:text-[15px]", light ? "text-silver-500" : "text-silver-600")}>
            {description}
          </p>
        )}
      </div>
      {link && (
        <Link
          to={link}
          className={cn(
            "group inline-flex items-center gap-2 text-sm font-medium transition",
            light ? "text-silver-400 hover:text-white" : "text-navy-700 hover:text-steel",
          )}
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
