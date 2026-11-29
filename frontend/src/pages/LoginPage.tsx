import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";

const loginSchema = z.object({
  email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
  password: z.string().min(1, "Bitte geben Sie Ihr Passwort ein."),
});
type LoginValues = z.infer<typeof loginSchema>;

const DEMO_ACCOUNTS = [
  { label: "Kunde", email: "customer@autovia.de", role: "customer" },
  { label: "Händler", email: "dealer@autovia.de", role: "dealer" },
  { label: "Administrator", email: "admin@autovia.de", role: "admin" },
];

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
    <div className="container grid min-h-[calc(100vh-5rem)] gap-12 py-12 lg:grid-cols-2 lg:items-center lg:py-20">
      <div className="mx-auto w-full max-w-md">
        <p className="label-caps">Willkommen zurück</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
          Melden Sie sich an.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-silver-600">
          Verwalten Sie Ihre Merkliste, gespeicherten Suchen und Anfragen – oder nutzen Sie das Händler- und Adminportal.
        </p>

        <form className="mt-8 space-y-5" onSubmit={form.handleSubmit(submit)} noValidate>
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
            <Input
              label="E-Mail-Adresse"
              type="email"
              autoComplete="email"
              placeholder="ihre@email.de"
              className="pl-10"
              error={form.formState.errors.email?.message}
              {...form.register("email")}
            />
          </div>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
            <Input
              label="Passwort"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pl-10 pr-11"
              error={form.formState.errors.password?.message}
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-[34px] flex h-8 w-8 items-center justify-center text-silver-600 transition hover:text-navy-900"
              aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Anmeldung läuft …" : <>Anmelden <ArrowRight className="h-4 w-4" /></>}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-silver-600">
          Noch kein Konto? <Link to="/registrieren" className="font-medium text-steel-700 underline underline-offset-2">Jetzt registrieren</Link>
        </p>
        <p className="mt-2 text-center text-sm text-silver-600">
          Händler? <Link to="/haendler-registrieren" className="font-medium text-steel-700 underline underline-offset-2">Händlerkonto erstellen</Link>
        </p>

        <div className="mt-10 rounded-lg border border-dashed border-steel/40 bg-steel/5 p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-steel-700">Demo-Zugänge</p>
          <p className="mt-1.5 text-xs text-silver-600">Passwort für alle Demo-Konten: <code className="rounded-sm bg-white px-1.5 py-0.5 font-semibold text-navy-900">Demo1234!</code></p>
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
                className="rounded-md border border-steel/30 bg-white px-3 py-2 text-xs font-medium text-navy-800 transition hover:border-steel hover:bg-steel/5"
              >
                Als {account.label} anmelden
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative hidden min-h-[520px] overflow-hidden rounded-xl bg-navy-900 lg:block">
        <img src="/images/cars/car-07.jpg" alt="Premium-Fahrzeug im Showroom" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-8 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-steel-300">AUTOVIA Marktplatz</p>
          <h2 className="mt-2 max-w-md font-display text-3xl font-semibold leading-tight">
            Ihr nächster Wagen ist nur einen Klick entfernt.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-silver-400">
            Über 500 Fahrzeuge, geprüfte Händler und eine KI-Beratung, die nur echte Inserate empfiehlt.
          </p>
        </div>
      </div>
    </div>
  );
}
