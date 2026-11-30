import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Store,
  Tag,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
  password: z.string().min(1, "Bitte geben Sie Ihr Passwort ein."),
});
type LoginValues = z.infer<typeof loginSchema>;

const CAR_IMAGE = "/images/cars/car-11.jpg";

const DEMO_ACCOUNTS = [
  { label: "Kunde", email: "customer@autovia.de", icon: UserRound },
  { label: "Händler", email: "dealer@autovia.de", icon: Store },
  { label: "Administrator", email: "admin@autovia.de", icon: ShieldCheck },
];

const FEATURES = [
  { icon: BadgeCheck, label: "Geprüfte Händler" },
  { icon: Tag, label: "Transparente Preise" },
  { icon: Sparkles, label: "AUTOVIA AI Fahrzeugberatung" },
];

const STATS = [
  { value: "500+", label: "Fahrzeuge" },
  { value: "15", label: "geprüfte Händler" },
  { value: "100%", label: "Demo-Daten" },
];

function VisualScene({ compact = false }: { compact?: boolean }) {
  return (
    <div className={cn("auth-visual relative overflow-hidden bg-midnight", compact ? "h-36" : "h-full")}>
      <img
        src={CAR_IMAGE}
        alt=""
        aria-hidden="true"
        className="auth-ken-burns absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="auth-visual-overlay absolute inset-0" />

      {compact ? (
        <div className="absolute inset-x-0 bottom-3 px-5">
          <p className="font-display text-lg font-semibold tracking-tight text-white">
            Ihr nächster Wagen beginnt hier.
          </p>
        </div>
      ) : (
        <>
          <div
            className="auth-spec-chip absolute right-7 top-7 flex items-center gap-2.5 px-3 py-2 text-xs text-white animate-fade-up motion-reduce:animate-none"
            style={{ animationDelay: "140ms" }}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-steel-300 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-steel-300" />
            </span>
            <span className="font-medium tracking-wide">Audi R8 · 5.2 V10 · 620 PS</span>
          </div>

          <div className="absolute inset-x-0 bottom-[9%] px-8 lg:px-10">
            <div className="max-w-[620px]">
              <div
                className="mb-4 flex items-center gap-3 animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: "60ms" }}
              >
                <span className="h-px w-10 bg-steel-300" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-steel-300">
                  AUTOVIA Marktplatz
                </span>
              </div>

              <h2
                className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-semibold leading-[1.05] tracking-tight text-white animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: "120ms" }}
              >
                Ihr nächster Wagen <span className="auth-gradient-text">beginnt hier.</span>
              </h2>

              <div
                className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-medium text-silver-200 animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: "200ms" }}
              >
                {FEATURES.map(({ icon: Icon, label }) => (
                  <span key={label} className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-steel-300" aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>

              <div
                className="mt-5 grid grid-cols-3 gap-3 animate-fade-up motion-reduce:animate-none"
                style={{ animationDelay: "280ms" }}
              >
                {STATS.map((stat) => (
                  <div key={stat.label} className="auth-glass-card px-3.5 py-3">
                    <p className="font-display text-lg font-semibold leading-none text-white sm:text-xl">{stat.value}</p>
                    <p className="mt-1.5 text-[11px] leading-tight text-silver-300">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const submit = async (values: LoginValues) => {
    setError("");
    try {
      const user = await login(values.email, values.password);
      toast(`Willkommen zurück, ${user.full_name.split(" ")[0]}!`);
      const weiter = searchParams.get("weiter");
      if (weiter && weiter.startsWith("/")) navigate(weiter);
      else if (user.role === "dealer") navigate("/haendler-portal");
      else if (user.role === "admin") navigate("/admin");
      else navigate("/konto");
    } catch (err) {
      setError(getApiError(err, "Anmeldung fehlgeschlagen. Bitte prüfen Sie Ihre Zugangsdaten."));
    }
  };

  return (
    <div className="auth-shell min-h-[calc(100vh-5rem)] bg-ink lg:h-[calc(100vh-5rem)] lg:overflow-hidden">
      <div className="grid min-h-[calc(100vh-5rem)] grid-cols-1 lg:h-full lg:grid-cols-[58%_42%]">
        <div className="lg:hidden">
          <VisualScene compact />
        </div>

        <div className="hidden lg:block">
          <VisualScene />
        </div>

        <div className="auth-form-side relative flex items-center justify-center px-5 py-8 sm:px-8 lg:px-10 lg:py-6">
          <div
            className="auth-panel relative w-full max-w-[420px] p-6 animate-fade-up motion-reduce:animate-none sm:p-7"
            style={{ animationDelay: "80ms" }}
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="h-px w-9 bg-[var(--auth-accent)]" />
              <span className="auth-eyebrow">Willkommen zurück</span>
            </div>

            <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight text-[var(--auth-text)]">
              Melden Sie sich an.
            </h1>
            <p className="auth-muted mt-2 text-[13px] leading-relaxed">
              Verwalten Sie Ihre Merkliste, gespeicherten Suchen und Anfragen.
            </p>

            <form className="mt-6 space-y-3.5" onSubmit={form.handleSubmit(submit)} noValidate>
              {error && (
                <div className="auth-error rounded-md border px-3.5 py-2.5 text-[13px]" role="alert">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="auth-label mb-1.5 block">
                  E-Mail-Adresse
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="ihre@email.de"
                    aria-invalid={Boolean(form.formState.errors.email)}
                    className="auth-input pl-11 pr-3"
                    {...form.register("email")}
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="mt-1.5 text-[11px] text-[var(--auth-error)]" role="alert">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="auth-label mb-1.5 block">
                  Passwort
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    className="auth-input pl-11 pr-20"
                    {...form.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="auth-toggle absolute right-2 top-1/2 flex h-9 -translate-y-1/2 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium"
                    aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                    title={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span className="hidden sm:inline">{showPassword ? "Verbergen" : "Anzeigen"}</span>
                  </button>
                </div>
                {form.formState.errors.password && (
                  <p className="mt-1.5 text-[11px] text-[var(--auth-error)]" role="alert">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="ghost"
                size="lg"
                className="auth-primary w-full transition-[transform,box-shadow,filter] duration-200 focus-visible:ring-steel-300 focus-visible:ring-offset-0"
                style={{ backgroundImage: "linear-gradient(135deg, #6685AB 0%, #3D5470 100%)" }}
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? (
                  "Anmeldung läuft …"
                ) : (
                  <>
                    Anmelden <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            <div className="auth-muted mt-5 space-y-1 text-center text-[13px]">
              <p>
                Noch kein Konto?{" "}
                <Link to="/registrieren" className="auth-link font-medium">
                  Jetzt registrieren
                </Link>
              </p>
              <p>
                Händler?{" "}
                <Link to="/haendler-registrieren" className="auth-link font-medium">
                  Händlerkonto erstellen
                </Link>
              </p>
            </div>

            <details className="auth-demo group mt-5 border-t border-[var(--auth-border)] pt-4" open>
              <summary className="auth-demo-summary flex cursor-pointer list-none items-center justify-between">
                <span className="auth-eyebrow">Demo-Zugänge</span>
                <ChevronDown
                  className="h-3.5 w-3.5 text-[var(--auth-soft)] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="auth-muted mt-2 text-[11px] leading-relaxed">
                Passwort für alle Demo-Konten:{" "}
                <code className="auth-code rounded-sm px-1.5 py-0.5 font-semibold">Demo1234!</code>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = account.icon;
                  return (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => {
                        form.setValue("email", account.email);
                        form.setValue("password", "Demo1234!");
                        void submit({ email: account.email, password: "Demo1234!" });
                      }}
                      className="auth-pill flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-medium transition-colors"
                      aria-label={`Als ${account.label} anmelden`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {account.label}
                    </button>
                  );
                })}
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}
