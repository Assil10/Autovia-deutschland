import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "dark" | "light" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export function buttonStyles(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-steel focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    {
      primary: "bg-steel text-white hover:bg-steel-600",
      dark: "bg-navy-900 text-white hover:bg-navy-800",
      light: "border border-silver-500/60 bg-white text-navy-900 hover:border-navy-900/30 hover:bg-silver-200",
      outline: "border border-navy-900/15 text-navy-900 hover:bg-navy-900 hover:text-white",
      ghost: "text-navy-700 hover:bg-navy-900/5",
      danger: "bg-red-600 text-white hover:bg-red-700",
    }[variant],
    {
      sm: "h-9 px-3.5 text-[13px]",
      md: "h-11 px-5 text-sm",
      lg: "h-12 px-6 text-[15px]",
    }[size],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={buttonStyles(variant, size, className)} {...props} />
  ),
);

Button.displayName = "Button";
