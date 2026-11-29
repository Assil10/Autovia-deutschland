import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LockKeyhole, Mail, User } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";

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

export function RegisterPage() {
  const [error, setError] = useState("");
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
    <div className="container py-12">
      <div className="mx-auto max-w-2xl">
        <p className="label-caps">Kundenkonto</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
          Kostenlos registrieren.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-silver-600">
          Speichern Sie Fahrzeuge auf Ihrer Merkliste, verwalten Sie Suchen und schreiben Sie Händler direkt an.
        </p>

        <form className="surface mt-8 space-y-5 p-6 sm:p-8" onSubmit={form.handleSubmit(submit)} noValidate>
          {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
              <Input label="Vollständiger Name" autoComplete="name" className="pl-10" error={form.formState.errors.full_name?.message} {...form.register("full_name")} />
            </div>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
              <Input label="E-Mail-Adresse" type="email" autoComplete="email" className="pl-10" error={form.formState.errors.email?.message} {...form.register("email")} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
              <Input label="Passwort" type="password" autoComplete="new-password" className="pl-10" hint="Mindestens 8 Zeichen, Buchstaben und Zahlen." error={form.formState.errors.password?.message} {...form.register("password")} />
            </div>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3.5 top-[38px] h-4 w-4 text-silver-600" />
              <Input label="Passwort wiederholen" type="password" autoComplete="new-password" className="pl-10" error={form.formState.errors.confirm?.message} {...form.register("confirm")} />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <Input label="Telefon (optional)" {...form.register("phone")} />
            <Input label="PLZ (optional)" {...form.register("postal_code")} />
            <Input label="Stadt (optional)" {...form.register("city")} />
          </div>

          <div className="space-y-3 border-t border-silver-300 pt-5 text-sm">
            <label className="flex items-start gap-2.5 text-silver-600">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-steel" {...form.register("accept_terms")} />
              <span>
                Ich akzeptiere die <Link to="/agb" className="text-steel-700 underline underline-offset-2">AGB</Link> und die <Link to="/datenschutz" className="text-steel-700 underline underline-offset-2">Datenschutzerklärung</Link>.
                {form.formState.errors.accept_terms && <span className="block text-xs text-red-600">{form.formState.errors.accept_terms.message}</span>}
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-silver-600">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-steel" {...form.register("newsletter_opt_in")} />
              Ich möchte gelegentlich Markt-Updates per E-Mail erhalten (optional).
            </label>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Konto wird erstellt …" : <>Konto erstellen <ArrowRight className="h-4 w-4" /></>}
          </Button>
          <p className="text-center text-sm text-silver-600">
            Bereits registriert? <Link to="/anmelden" className="font-medium text-steel-700 underline underline-offset-2">Anmelden</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
