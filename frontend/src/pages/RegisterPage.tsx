import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Heart,
  LockKeyhole,
  Mail,
  Search,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    full_name: z.string().min(2, "Bitte geben Sie Ihren Namen ein."),
    email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
    password: z
      .string()
      .min(8, "Das Passwort muss mindestens 8 Zeichen haben.")
      .regex(/[a-zA-Z]/, "Das Passwort muss Buchstaben enthalten.")
      .regex(/\d/, "Das Passwort muss Zahlen enthalten."),
    confirm: z.string(),
    phone: z.string().optional(),
    city: z.string().optional(),
    postal_code: z.string().optional(),
    newsletter_opt_in: z.boolean(),
    accept_terms: z.literal(true, { errorMap: () => ({ message: "Bitte akzeptieren Sie die Nutzungsbedingungen." }) }),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Die Passwörter stimmen nicht überein.",
  });

type Values = z.infer<typeof schema>;

const CAR_IMAGE = "/images/cars/car-11.jpg";

const BENEFITS = [
  { icon: Heart, title: "Merkliste", text: "Favoriten speichern und jederzeit wiederfinden." },
  { icon: Search, title: "Gespeicherte Suchen", text: "Suchprofile anlegen und neue Treffer verfolgen." },
  { icon: Mail, title: "Direkt mit Händlern schreiben", text: "Anfragen stellen und Antworten im Postfach behalten." },
];

function passwordChecks(value: string) {
  return {
    length: value.length >= 8,
    letters: /[a-zA-Z]/.test(value),
    numbers: /\d/.test(value),
  };
}

function strengthScore(value: string) {
  const c = passwordChecks(value);
  return (c.length ? 1 : 0) + (c.letters ? 1 : 0) + (c.numbers ? 1 : 0);
}

export function RegisterPage() {
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { register: registerUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "", email: "", password: "", confirm: "", phone: "", city: "",
      postal_code: "", newsletter_opt_in: false, accept_terms: true as const,
    },
  });

  const passwordValue = form.watch("password") ?? "";
  const checks = passwordChecks(passwordValue);
  const score = strengthScore(passwordValue);

  const submit = async (values: Values) => {
    setError("");
    try {
      await registerUser({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        phone: values.phone || undefined,
        city: values.city || undefined,
        postal_code: values.postal_code || undefined,
        newsletter_opt_in: values.newsletter_opt_in,
        accept_terms: values.accept_terms,
      });
      toast("Ihr Konto wurde erstellt. Willkommen bei AUTOVIA!");
      navigate("/konto");
    } catch (err) {
      setError(getApiError(err, "Registrierung fehlgeschlagen."));
    }
  };

  return (
    <div className="auth-shell min-h-[calc(100vh-5rem)] bg-ink lg:h-[calc(100vh-5rem)] lg:overflow-hidden">
      <div className="grid min-h-[calc(100vh-5rem)] grid-cols-1 lg:h-full lg:grid-cols-[52%_48%]">
        <div className="hidden lg:block">
          <div className="auth-visual relative h-full overflow-hidden bg-midnight">
            <img src={CAR_IMAGE} alt="" aria-hidden="true" className="auth-ken-burns absolute inset-0 h-full w-full object-cover object-center" />
            <div className="auth-visual-overlay absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 px-10 pb-12">
              <p className="auth-eyebrow mb-3">Kostenlos registrieren</p>
              <h2 className="max-w-[520px] font-display text-[clamp(2rem,3.5vw,3rem)] font-semibold leading-[1.05] tracking-tight text-white animate-fade-up motion-reduce:animate-none">
                Ihr Konto für <span className="auth-gradient-text">Merkliste & mehr.</span>
              </h2>
              <ul className="mt-6 space-y-3">
                {BENEFITS.map((benefit) => (
                  <li key={benefit.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-steel/20 text-steel-300">
                      <benefit.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">{benefit.title}</p>
                      <p className="text-xs text-silver-400">{benefit.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="auth-form-side relative flex items-center justify-center px-5 py-6 sm:px-8 lg:px-8 lg:py-4">
          <div className="auth-panel relative w-full max-w-[460px] p-5 animate-fade-up motion-reduce:animate-none sm:p-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="h-px w-9 bg-[var(--auth-accent)]" />
              <span className="auth-eyebrow">Konto erstellen</span>
            </div>
            <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight text-[var(--auth-text)]">
              Jetzt registrieren.
            </h1>

            <form className="mt-4 space-y-3" onSubmit={form.handleSubmit(submit)} noValidate>
              {error && (
                <div className="auth-error rounded-md border px-3 py-2 text-[12px]" role="alert">
                  {error}
                </div>
              )}

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--auth-soft)]">Zugangsdaten</p>
                <div className="space-y-2.5">
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-soft)]" aria-hidden="true" />
                    <input id="email" type="email" autoComplete="email" placeholder="ihre@email.de" aria-invalid={Boolean(form.formState.errors.email)} className="auth-input pl-11 pr-3" {...form.register("email")} />
                  </div>
                  {form.formState.errors.email && <p className="text-[11px] text-[var(--auth-error)]" role="alert">{form.formState.errors.email.message}</p>}

                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-soft)]" aria-hidden="true" />
                    <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="••••••••" aria-invalid={Boolean(form.formState.errors.password)} className="auth-input pl-11 pr-20" {...form.register("password")} />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} className="auth-toggle absolute right-2 top-1/2 flex h-9 -translate-y-1/2 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium" aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.password && <p className="text-[11px] text-[var(--auth-error)]" role="alert">{form.formState.errors.password.message}</p>}

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={cn(
                        "h-full transition-all duration-300",
                        score === 0 && "w-0",
                        score === 1 && "w-1/3 bg-red-400",
                        score === 2 && "w-2/3 bg-amber-400",
                        score === 3 && "w-full bg-emerald-400",
                      )}
                    />
                  </div>
                  <ul className="grid grid-cols-3 gap-1 text-[10px] text-[var(--auth-soft)]">
                    <li className={cn("flex items-center gap-1", checks.length && "text-emerald-300")}><Check className="h-3 w-3" /> 8+ Zeichen</li>
                    <li className={cn("flex items-center gap-1", checks.letters && "text-emerald-300")}><Check className="h-3 w-3" /> Buchstaben</li>
                    <li className={cn("flex items-center gap-1", checks.numbers && "text-emerald-300")}><Check className="h-3 w-3" /> Zahlen</li>
                  </ul>

                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-soft)]" aria-hidden="true" />
                    <input id="confirm" type={showConfirm ? "text" : "password"} autoComplete="new-password" placeholder="Passwort wiederholen" aria-invalid={Boolean(form.formState.errors.confirm)} className="auth-input pl-11 pr-20" {...form.register("confirm")} />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)} className="auth-toggle absolute right-2 top-1/2 flex h-9 -translate-y-1/2 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium" aria-label={showConfirm ? "Passwort verbergen" : "Passwort anzeigen"}>
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.confirm && <p className="text-[11px] text-[var(--auth-error)]" role="alert">{form.formState.errors.confirm.message}</p>}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--auth-soft)]">Kontaktdaten (optional)</p>
                <div className="grid grid-cols-3 gap-2">
                  <input placeholder="Name" className="auth-input px-3" {...form.register("full_name")} />
                  <input placeholder="PLZ" className="auth-input px-3" {...form.register("postal_code")} />
                  <input placeholder="Stadt" className="auth-input px-3" {...form.register("city")} />
                </div>
                {form.formState.errors.full_name && <p className="mt-1 text-[11px] text-[var(--auth-error)]" role="alert">{form.formState.errors.full_name.message}</p>}
              </div>

              <div className="space-y-2 text-[12px] text-[var(--auth-muted)]">
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-steel" {...form.register("accept_terms")} />
                  <span>
                    Ich akzeptiere die <Link to="/agb" className="auth-link">AGB</Link> und die <Link to="/datenschutz" className="auth-link">Datenschutzerklärung</Link>.
                    {form.formState.errors.accept_terms && <span className="block text-[11px] text-[var(--auth-error)]">{form.formState.errors.accept_terms.message}</span>}
                  </span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-steel" {...form.register("newsletter_opt_in")} />
                  Markt-Updates per E-Mail (optional).
                </label>
              </div>

              <Button
                type="submit"
                variant="ghost"
                size="lg"
                className="auth-primary w-full transition-[transform,box-shadow,filter] duration-200"
                style={{ backgroundImage: "linear-gradient(135deg, #6685AB 0%, #3D5470 100%)" }}
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? "Konto wird erstellt …" : <>Konto erstellen <ArrowRight className="h-4 w-4" /></>}
              </Button>

              <div className="text-center text-[12px] text-[var(--auth-muted)]">
                <p>Bereits ein Konto? <Link to="/anmelden" className="auth-link font-medium">Anmelden</Link></p>
                <p className="mt-1">Händler? <Link to="/haendler-registrieren" className="auth-link font-medium">Händlerkonto erstellen</Link></p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
