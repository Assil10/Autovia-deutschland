import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const fieldClasses =
  "w-full rounded-md border border-silver-500/70 bg-white px-3.5 text-sm text-navy-900 placeholder:text-silver-600 transition focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20 disabled:cursor-not-allowed disabled:bg-silver-200/50";

interface FieldWrapperProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}

export function FieldWrapper({ label, error, hint, required, htmlFor, children, className }: FieldWrapperProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[13px] font-medium text-navy-800">
          {label}
          {required && <span className="ml-0.5 text-steel">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-silver-600">{hint}</p>
      ) : null}
    </div>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, containerClassName, id, required, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={id} className={containerClassName}>
      <input
        ref={ref}
        id={id}
        className={cn(fieldClasses, "h-11", error && "border-red-400 focus:border-red-500 focus:ring-red-500/15", className)}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </FieldWrapper>
  ),
);

Input.displayName = "Input";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, options, placeholder, className, containerClassName, id, required, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={id} className={containerClassName}>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          className={cn(fieldClasses, "h-11 appearance-none pr-10", error && "border-red-400", className)}
          aria-invalid={Boolean(error)}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-600" />
      </div>
    </FieldWrapper>
  ),
);

Select.displayName = "Select";

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, containerClassName, id, required, ...props }, ref) => (
    <FieldWrapper label={label} error={error} hint={hint} required={required} htmlFor={id} className={containerClassName}>
      <textarea
        ref={ref}
        id={id}
        className={cn(fieldClasses, "min-h-[120px] py-3", error && "border-red-400", className)}
        aria-invalid={Boolean(error)}
        {...props}
      />
    </FieldWrapper>
  ),
);

Textarea.displayName = "Textarea";
