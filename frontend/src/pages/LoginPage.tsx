import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
  password: z.string().min(1, "Bitte geben Sie Ihr Passwort ein."),
});
type LoginValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: "Kunde", email: "customer@autovia.de" },
  { label: "Händler", email: "dealer@autovia.de" },
  { label: "Administrator", email: "admin@autovia.de" },
];

const inputClasses =
  "h-12 w-full rounded-md border border-silver-500/70 bg-white px-3.5 text-sm text-navy-900 placeholder:text-silver-600 transition focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20";

function CarScene({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-midnight ${compact ? "h-40" : "h-full"}`}>
      <img
        src="/images/cars/car-27.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-midnight/80 via-midnight/15 to-midnight/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-midnight/70 via-transparent to-transparent" />
      {!compact && (
        <div className="absolute inset-x-0 bottom-0 p-10 text-white sm:p-12">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px w-10 bg-steel-300" />
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-steel-300">
              AUTOVIA Marktplatz
            </span>
          </div>
          <p className="max-w-sm font-display text-2xl font-semibold leading-snug sm:text-3xl">
            Ihr nächster Wagen beginnt hier.
          </p>
        </div>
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
    <div className="min-h-[calc(100vh-5rem)] bg-white">
      <div className="lg:hidden">
        <CarScene compact />
      </div>

      <div className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-[minmax(0,1.25fr)_minmax(420px,0.75fr)]">
        <div className="hidden lg:block">
          <CarScene />
        </div>

        <div className="flex items-center justify-center px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
          <div className="w-full max-w-[420px] rounded-xl border border-silver-500/40 bg-white p-7 shadow-card sm:p-9">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-9 bg-steel" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-steel-700">
                Willkommen zurück
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold tracking-tight text-navy-900">Melden Sie sich an.</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-silver-600">
              Verwalten Sie Ihre Merkliste, gespeicherten Suchen und Anfragen.
            </p>

            <form className="mt-7 space-y-4" onSubmit={form.handleSubmit(submit)} noValidate>
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-navy-800">
                  E-Mail-Adresse
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-600" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="ihre@email.de"
                    aria-invalid={Boolean(form.formState.errors.email)}
                    className={`${inputClasses} pl-11`}
                    {...form.register("email")}
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {form.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-navy-800">
                  Passwort
                </label>
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-600" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    aria-invalid={Boolean(form.formState.errors.password)}
                    className={`${inputClasses} pl-11 pr-12`}
                    {...form.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-silver-600 transition hover:bg-silver-200 hover:text-navy-900"
                    aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {form.formState.errors.password && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {form.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="dark"
                size="lg"
                className="w-full"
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

            <div className="mt-6 space-y-1.5 text-center text-sm text-silver-600">
              <p>
                Noch kein Konto?{" "}
                <Link to="/registrieren" className="font-medium text-steel-700 underline underline-offset-2">
                  Jetzt registrieren
                </Link>
              </p>
              <p>
                Händler?{" "}
                <Link to="/haendler-registrieren" className="font-medium text-steel-700 underline underline-offset-2">
                  Händlerkonto erstellen
                </Link>
              </p>
            </div>

            <div className="mt-7 border-t border-silver-300 pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-steel-700">Demo-Zugänge</p>
              <p className="mt-1.5 text-xs leading-relaxed text-silver-600">
                Passwort für alle Demo-Konten:{" "}
                <code className="rounded-sm bg-silver-200 px-1.5 py-0.5 font-semibold text-navy-900">Demo1234!</code>
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      form.setValue("email", account.email);
                      form.setValue("password", "Demo1234!");
                      void submit({ email: account.email, password: "Demo1234!" });
                    }}
                    className="rounded-md border border-silver-500/70 bg-white px-3 py-2 text-xs font-medium text-navy-800 transition hover:border-steel hover:bg-steel/5"
                  >
                    Als {account.label} anmelden
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
