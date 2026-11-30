import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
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
  "h-12 w-full rounded-md border border-white/15 bg-white/95 px-3.5 text-sm text-navy-900 placeholder:text-silver-600 transition focus:border-steel-300 focus:outline-none focus:ring-2 focus:ring-steel/30";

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
    <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden bg-midnight">
      <div className="absolute inset-0">
        <img
          src="/images/cars/car-29.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-105 object-cover object-center blur-[2px]"
        />
        <div className="absolute inset-0 bg-hero-fade" />
        <div className="absolute inset-0 bg-gradient-to-b from-midnight/55 via-midnight/25 to-midnight/90" />
        <div
          className="absolute inset-0"
          style={{ background: "radial-gradient(circle at 78% 32%, rgba(102, 133, 171, 0.24), transparent 42%)" }}
        />
      </div>

      <div className="container relative flex min-h-[calc(100vh-5rem)] items-center py-16 sm:py-20">
        <div className="grid w-full gap-12 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-center lg:gap-20">
          <div className="relative">
            <div className="absolute -inset-5 rounded-2xl bg-steel/15 blur-2xl" />
            <div className="relative rounded-xl border border-white/15 bg-ink/55 p-6 shadow-lift backdrop-blur-xl sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <span className="h-px w-10 bg-steel-300" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-steel-300">
                  Willkommen zurück
                </span>
              </div>

              <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Melden Sie sich an.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-silver-400">
                Verwalten Sie Ihre Merkliste, gespeicherten Suchen und Anfragen – oder nutzen Sie das Händler- und
                Adminportal.
              </p>

              <form className="mt-8 space-y-5" onSubmit={form.handleSubmit(submit)} noValidate>
                {error && (
                  <div
                    className="rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                    role="alert"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mb-1.5 block text-[13px] font-medium text-silver-200">
                    E-Mail-Adresse
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-500" />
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
                    <p className="mt-1.5 text-xs text-red-300" role="alert">
                      {form.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-silver-200">
                    Passwort
                  </label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-silver-500" />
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
                      className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-silver-500 transition hover:bg-white/10 hover:text-white"
                      aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.password && (
                    <p className="mt-1.5 text-xs text-red-300" role="alert">
                      {form.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="light"
                  size="lg"
                  className="w-full border-white/20 bg-white text-navy-900 hover:bg-silver-300"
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

              <div className="mt-6 space-y-1.5 text-center text-sm text-silver-400">
                <p>
                  Noch kein Konto?{" "}
                  <Link to="/registrieren" className="font-medium text-white underline underline-offset-2">
                    Jetzt registrieren
                  </Link>
                </p>
                <p>
                  Händler?{" "}
                  <Link to="/haendler-registrieren" className="font-medium text-white underline underline-offset-2">
                    Händlerkonto erstellen
                  </Link>
                </p>
              </div>

              <div className="mt-8 border-t border-white/10 pt-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-steel-300">Demo-Zugänge</p>
                <p className="mt-2 text-xs leading-relaxed text-silver-400">
                  Passwort für alle Demo-Konten:{" "}
                  <code className="rounded-sm border border-white/10 bg-white/10 px-1.5 py-0.5 font-semibold text-white">
                    Demo1234!
                  </code>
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
                      className="rounded-md border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-silver-200 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
                    >
                      Als {account.label} anmelden
                    </button>
                  ))}
                </div>
                <p className="mt-5 flex items-center gap-2 text-xs text-silver-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-steel-300" /> Demo-Daten bleiben lokal auf diesem Gerät.
                </p>
              </div>
            </div>
          </div>

          <div className="hidden max-w-md lg:block lg:justify-self-end">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-10 bg-steel-300" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-steel-300">
                AUTOVIA Marktplatz
              </span>
            </div>
            <h2 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white">
              Ihr nächster Wagen ist nur einen Klick entfernt.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-silver-400">
              Über 500 Fahrzeuge, geprüfte Händler und eine KI-Beratung, die nur echte Inserate empfiehlt.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-xs">
              <div>
                <p className="font-display text-xl font-semibold text-white">500+</p>
                <p className="mt-1 text-silver-500">Fahrzeuge</p>
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-white">15</p>
                <p className="mt-1 text-silver-500">Händler</p>
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-white">KI</p>
                <p className="mt-1 text-silver-500">Beratung</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
