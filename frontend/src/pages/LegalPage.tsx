import { ArrowRight, FileText, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";

type LegalPageName = "faq" | "impressum" | "datenschutz" | "agb";

const CONTENT: Record<LegalPageName, { eyebrow: string; title: string; description: string }> = {
  faq: {
    eyebrow: "Häufige Fragen",
    title: "Gut zu wissen.",
    description: "Antworten auf die wichtigsten Fragen rund um AUTOVIA, Inserate und Demo-Konten.",
  },
  impressum: {
    eyebrow: "Rechtliches",
    title: "Impressum.",
    description: "Angaben zum Betreiber dieses Demonstrationsprojekts.",
  },
  datenschutz: {
    eyebrow: "Rechtliches",
    title: "Datenschutz.",
    description: "Wie dieses Demo-Projekt personenbezogene Daten verarbeitet.",
  },
  agb: {
    eyebrow: "Rechtliches",
    title: "Nutzungsbedingungen.",
    description: "Regeln für die Nutzung der AUTOVIA-Demo.",
  },
};

export function LegalPage({ page }: { page: LegalPageName }) {
  const meta = CONTENT[page];

  return (
    <>
      <PageHeader eyebrow={meta.eyebrow} title={meta.title} description={meta.description} />
      <div className="container py-10">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[220px_1fr]">
          <aside className="space-y-1 lg:sticky lg:top-24 lg:self-start">
            {(Object.keys(CONTENT) as LegalPageName[]).map((key) => (
              <Link
                key={key}
                to={`/${key}`}
                className={`block rounded-md px-3 py-2.5 text-sm font-medium transition ${
                  key === page ? "bg-navy-900 text-white" : "text-navy-800 hover:bg-silver-200"
                }`}
              >
                {CONTENT[key].title}
              </Link>
            ))}
            <div className="mt-6 rounded-md border border-steel/25 bg-steel/5 p-4 text-xs leading-relaxed text-silver-600">
              <ShieldCheck className="h-4 w-4 text-steel" />
              <p className="mt-2">AUTOVIA ist ein reines Demonstrationsprojekt. Alle Fahrzeuge, Händler und Anfragen sind synthetisch.</p>
            </div>
          </aside>

          <article className="surface prose-custom p-6 sm:p-8">
            {page === "faq" && <Faq />}
            {page === "impressum" && <Impressum />}
            {page === "datenschutz" && <Datenschutz />}
            {page === "agb" && <Agb />}

            <div className="mt-10 flex flex-wrap gap-3 border-t border-silver-300 pt-6">
              <Link to="/fahrzeuge"><Button>Fahrzeuge entdecken <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link to="/ai"><Button variant="light">AUTOVIA AI ausprobieren</Button></Link>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}

function Faq() {
  const items = [
    {
      q: "Sind die Fahrzeuge und Händler echt?",
      a: "Nein. AUTOVIA ist ein Demonstrationsprojekt. Sämtliche Fahrzeuge, Händler, Anfragen und Bewertungen sind synthetische Beispieldaten. Die verwendeten Fahrzeugfotos dienen ausschließlich der Illustration.",
    },
    {
      q: "Wie melde ich mich als Kunde an?",
      a: "Klicken Sie auf „Anmelden“ und nutzen Sie den Demo-Zugang customer@autovia.de mit dem Passwort Demo1234!. Alternativ können Sie ein eigenes Konto registrieren.",
    },
    {
      q: "Wie funktioniert das Händlerportal?",
      a: "Melden Sie sich mit dealer@autovia.de und Demo1234! an. Dort können Sie Inserate anlegen und veröffentlichen, Bilder hochladen, Anfragen beantworten und Ihr Profil bearbeiten. Als verifizierter Demo-Händler sind bereits Fahrzeuge vorhanden.",
    },
    {
      q: "Kann ich die Administration ausprobieren?",
      a: "Ja. Melden Sie sich mit admin@autovia.de und Demo1234! an. Im Adminbereich können Sie Nutzer, Händlerfreigaben, Inserate, Meldungen und den Katalog verwalten sowie Analysen einsehen.",
    },
    {
      q: "Woher stammen die KI-Empfehlungen?",
      a: "AUTOVIA AI durchsucht ausschließlich die Datenbank des Marktplatzes. Ist ein optionales Sprachmodell konfiguriert, formuliert es die Antwort; die Fahrzeugdaten stammen weiterhin aus echten Inseraten der Demo-Datenbank. Ohne Konfiguration greift ein deterministischer Regelwerk-Fallback – es werden keine Fahrzeuge erfunden.",
    },
    {
      q: "Ist die Finanzierung verbindlich?",
      a: "Nein. Der Rechner zeigt eine unverbindliche Orientierung auf Basis der Annuitätenformel. Konkrete Konditionen erhalten Sie im Realbetrieb von Händler oder Bank.",
    },
    {
      q: "Funktioniert der Marktplatz ohne Docker?",
      a: "Ja. Für den lokalen Betrieb wird standardmäßig eine SQLite-Datenbank verwendet. Für den Produktivbetrieb ist PostgreSQL vorgesehen; eine docker-compose.yml ist enthalten.",
    },
  ];

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-steel">Hilfe & Demo</p>
      <h2 className="mt-2 font-display text-2xl font-semibold text-navy-900">Häufige Fragen</h2>
      <div className="mt-6 divide-y divide-silver-300">
        {items.map((item) => (
          <details key={item.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-navy-900">
              {item.q}
              <span className="text-steel transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-silver-600">{item.a}</p>
          </details>
        ))}
      </div>
    </>
  );
}

function Impressum() {
  return (
    <>
      <div className="flex items-center gap-2">
        <FileText className="h-5 w-5 text-steel" />
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-steel">Demonstrationsprojekt</p>
      </div>
      <h2 className="mt-2 font-display text-2xl font-semibold text-navy-900">AUTOVIA Marktplatz</h2>
      <p className="mt-4 text-sm leading-relaxed text-silver-600">
        Dieses Projekt wurde ausschließlich zu Demonstrationszwecken erstellt. Es handelt sich nicht um ein kommerzielles Angebot und nicht um die Website eines realen Autohauses oder einer realen Plattform.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-silver-300 bg-light p-4">
          <p className="text-xs font-medium text-silver-600">Projekt</p>
          <p className="mt-1 text-sm font-medium text-navy-900">AUTOVIA – Deutscher Fahrzeugmarktplatz</p>
        </div>
        <div className="rounded-md border border-silver-300 bg-light p-4">
          <p className="text-xs font-medium text-silver-600">Kontakt (Demo)</p>
          <p className="mt-1 text-sm font-medium text-navy-900">hallo@autovia.example.de</p>
        </div>
        <div className="rounded-md border border-silver-300 bg-light p-4">
          <p className="text-xs font-medium text-silver-600">Anschrift (Demo)</p>
          <p className="mt-1 text-sm font-medium text-navy-900">Friedrichstraße 120, 10117 Berlin</p>
        </div>
        <div className="rounded-md border border-silver-300 bg-light p-4">
          <p className="text-xs font-medium text-silver-600">Verantwortlich</p>
          <p className="mt-1 text-sm font-medium text-navy-900">AUTOVIA Demo-Team</p>
        </div>
      </div>
      <p className="mt-6 text-sm leading-relaxed text-silver-600">
        Die im Footer und in dieser Seite genannten Kontaktdaten sind Platzhalter für die Demo und dürfen nicht für geschäftliche oder rechtliche Zwecke verwendet werden. Es besteht kein Vertragsverhältnis mit einem realen Anbieter.
      </p>
    </>
  );
}

function Datenschutz() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-steel">Datenverarbeitung</p>
      <h2 className="mt-2 font-display text-2xl font-semibold text-navy-900">Datenschutzhinweise</h2>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-silver-600">
        <section>
          <h3 className="font-semibold text-navy-900">1. Verantwortung</h3>
          <p className="mt-1">Verantwortlich für die Datenverarbeitung in dieser Demo ist das AUTOVIA Demo-Team. Die Angaben im Impressum sind Platzhalter.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">2. Welche Daten werden verarbeitet?</h3>
          <p className="mt-1">Bei der Registrierung verarbeiten wir Name, E-Mail-Adresse und – sofern angegeben – Telefonnummer, Adresse und Kontaktpräferenzen. Zusätzlich speichern wir Merklisten, gespeicherte Suchen und Anfragen, damit die Demo-Funktionen nutzbar sind.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">3. Zweck und Speicherdauer</h3>
          <p className="mt-1">Die Daten werden ausschließlich zur Bereitstellung der Demo-Funktionen verwendet. Es erfolgt keine Weitergabe an Dritte und keine Nutzung zu Werbezwecken. Daten können jederzeit durch Löschung des lokalen Demo-Kontos oder der lokalen Datenbank entfernt werden.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">4. Passwörter</h3>
          <p className="mt-1">Passwörter werden serverseitig mit bcrypt gehasht und niemals im Klartext gespeichert. Zugriffstoken werden im Browser des angemeldeten Nutzers vorgehalten.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">5. Externe Dienste</h3>
          <p className="mt-1">Die Demo kommt ohne bezahlte Dienste aus. Schriftarten und Fahrzeugbilder sind lokal hinterlegt. Optional kann serverseitig ein OpenAI-kompatibles Sprachmodell für die Formulierung von KI-Antworten konfiguriert werden; ohne Schlüssel bleibt die KI vollständig lokal und deterministisch.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">6. Ihre Rechte</h3>
          <p className="mt-1">In dieser Demo können Sie Ihr Profil und Ihre Einstellungen jederzeit im Bereich „Mein Konto“ ändern. Da es sich um ein nichtkommerzielles Testprojekt handelt, gelten die gesetzlichen Betreiberpflichten eines echten Marktplatzes hier nicht.</p>
        </section>
      </div>
    </>
  );
}

function Agb() {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-steel">Nutzung</p>
      <h2 className="mt-2 font-display text-2xl font-semibold text-navy-900">Nutzungsbedingungen</h2>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-silver-600">
        <section>
          <h3 className="font-semibold text-navy-900">§ 1 Geltungsbereich</h3>
          <p className="mt-1">Diese Bedingungen gelten für die Nutzung der AUTOVIA-Demo. Die Nutzung ist kostenfrei und ausschließlich zu Test- und Demonstrationszwecken gestattet.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">§ 2 Inhalte</h3>
          <p className="mt-1">Alle Fahrzeuge, Händlerprofile, Preise, Bilder und Anfragen sind synthetisch oder illustrativ. Es werden keine echten Kaufverträge vermittelt. Die FINANZIERUNGSBERECHNUNG ist unverbindlich.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">§ 3 Nutzerkonten</h3>
          <p className="mt-1">Nutzer sind verpflichtet, wahrheitsgemäße Angaben zu machen und ihre Zugangsdaten geheim zu halten. Das Händlerportal darf nur mit einer entsprechenden Demo-Rolle genutzt werden.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">§ 4 Haftung</h3>
          <p className="mt-1">AUTOVIA übernimmt keine Haftung für die Richtigkeit, Vollständigkeit oder Verfügbarkeit der dargestellten Demo-Daten. Die Software wird „wie sie ist“ bereitgestellt.</p>
        </section>
        <section>
          <h3 className="font-semibold text-navy-900">§ 5 Änderungen</h3>
          <p className="mt-1">Der Demo-Betreiber kann Inhalte und Funktionen jederzeit ändern, ergänzen oder entfernen. Es besteht kein Anspruch auf dauerhafte Verfügbarkeit.</p>
        </section>
      </div>
    </>
  );
}
