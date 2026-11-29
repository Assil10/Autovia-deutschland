import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, BadgeCheck, Building2, CheckCircle2, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { getApiError } from "@/lib/api";

const schema = z.object({
  full_name: z.string().min(2, "Bitte geben Sie Ihren Namen ein."),
  email: z.string().email("Bitte geben Sie eine gültige E-Mail-Adresse ein."),
  password: z.string().min(8, "Mindestens 8 Zeichen.").regex(/[a-zA-Z]/, "Buchstaben erforderlich.").regex(/\d/, "Zahlen erforderlich."),
  dealership_name: z.string().min(2, "Bitte geben Sie den Namen Ihres Händlers ein."),
  street: z.string().min(3, "Bitte geben Sie eine Straße ein."),
  postal_code: z.string().min(4, "Bitte geben Sie eine gültige PLZ ein."),
  city: z.string().min(2, "Bitte geben Sie eine Stadt ein."),
  phone: z.string().min(5, "Bitte geben Sie eine Telefonnummer ein."),
  website: z.string().optional(),
  description: z.string().optional(),
});
type Values = z.infer<typeof schema>;

export function DealerRegisterPage() {
  const [error, setError] = useState("");
  const { registerDealer } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { full_name: "", email: "", password: "", dealership_name: "", street: "", postal_code: "", city: "", phone: "", website: "", description: "" } });

  const submit = async (values: Values) => {
    setError("");
    try {
      await registerDealer(values);
      toast("Händlerkonto erstellt. Bitte beantragen Sie die Verifizierung im Portal.");
      navigate("/haendler-portal");
    } catch (err) {
      setError(getApiError(err, "Registrierung fehlgeschlagen."));
    }
  };

  return (
    <div className="container grid gap-10 py-12 lg:grid-cols-[1fr_320px]">
      <div>
        <p className="label-caps">Für Händler</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">
          Werden Sie AUTOVIA-Partner.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-silver-600">
          Erstellen Sie Ihr Händlerkonto und präsentieren Sie Ihre Fahrzeuge auf Deutschlands neuem Premium-Marktplatz. Die Verifizierung erfolgt anschließend durch unser Team.
        </p>

        <form className="surface mt-8 space-y-5 p-6 sm:p-8" onSubmit={form.handleSubmit(submit)} noValidate>
          {error && <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

          <div className="flex items-center gap-2 border-b border-silver-300 pb-3">
            <Building2 className="h-4 w-4 text-steel" />
            <h2 className="font-display text-base font-semibold text-navy-900">Händlerangaben</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Name des Händlers" error={form.formState.errors.dealership_name?.message} {...form.register("dealership_name")} />
            <Input label="Straße und Hausnummer" error={form.formState.errors.street?.message} {...form.register("street")} />
            <Input label="Postleitzahl" error={form.formState.errors.postal_code?.message} {...form.register("postal_code")} />
            <Input label="Stadt" error={form.formState.errors.city?.message} {...form.register("city")} />
            <Input label="Telefon" error={form.formState.errors.phone?.message} {...form.register("phone")} />
            <Input label="Webseite (optional)" placeholder="https://..." {...form.register("website")} />
          </div>
          <Textarea label="Kurzbeschreibung (optional)" placeholder="Was zeichnet Ihr Autohaus aus?" {...form.register("description")} />

          <div className="flex items-center gap-2 border-b border-silver-300 pb-3 pt-3">
            <LockKeyhole className="h-4 w-4 text-steel" />
            <h2 className="font-display text-base font-semibold text-navy-900">Ansprechperson & Zugang</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Vollständiger Name" error={form.formState.errors.full_name?.message} {...form.register("full_name")} />
            <Input label="E-Mail-Adresse" type="email" error={form.formState.errors.email?.message} {...form.register("email")} />
            <div className="sm:col-span-2">
              <Input label="Passwort" type="password" hint="Mindestens 8 Zeichen, Buchstaben und Zahlen." error={form.formState.errors.password?.message} {...form.register("password")} />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Konto wird erstellt …" : <>Händlerkonto erstellen <ArrowRight className="h-4 w-4" /></>}
          </Button>
          <p className="text-center text-sm text-silver-600">Bereits Partner? <Link to="/anmelden" className="font-medium text-steel-700 underline underline-offset-2">Anmelden</Link></p>
        </form>
      </div>

      <aside className="space-y-5">
        <div className="surface p-5">
          <BadgeCheck className="h-5 w-5 text-steel" />
          <h2 className="mt-3 font-display text-base font-semibold text-navy-900">Ihre Vorteile</h2>
          <ul className="mt-4 space-y-3 text-sm text-silver-600">
            {["Eigene Inserate mit Bildupload verwalten", "Anfragen direkt im Händlerportal beantworten", "Statistiken zu Aufrufen und Anfragen einsehen", "Verifizierungsabzeichen für Ihr Autohaus"].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg bg-navy-900 p-5 text-white">
          <p className="font-display text-base font-semibold">Demo-Händleraccount</p>
          <p className="mt-2 text-xs leading-relaxed text-silver-400">Mit <code className="text-white">dealer@autovia.de</code> und <code className="text-white">Demo1234!</code> können Sie das Portal sofort ausprobieren.</p>
        </div>
      </aside>
    </div>
  );
}
