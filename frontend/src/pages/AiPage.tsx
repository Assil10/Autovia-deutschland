import { useMutation } from "@tanstack/react-query";
import { ArrowRight, Bot, Loader2, Send, Sparkles, User as UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CompareButton } from "@/components/vehicles/CompareButton";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import api, { getApiError } from "@/lib/api";
import type { AiChatResponse, VehicleCard as VehicleCardType } from "@/lib/types";
import { formatKm, formatPrice } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  text: string;
  vehicles?: VehicleCardType[];
  criteria?: AiChatResponse["criteria"];
  provider?: "local" | "openai";
  suggestions?: string[];
}

const EXAMPLES = [
  "Ich suche einen zuverlässigen Kombi unter 25.000 Euro, mit Automatik und weniger als 100.000 Kilometern.",
  "Zeig mir Elektroautos von Tesla oder BMW bis 40.000 €.",
  "Ich brauche einen günstigen Gebrauchtwagen unter 15.000 € mit wenig Kilometern.",
  "Welche SUV mit Automatik und mehr als 200 PS habe ich im Angebot?",
];

export function AiPage() {
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Guten Tag! Beschreiben Sie mir einfach, welches Fahrzeug Sie suchen – Budget, Karosserie, Kraftstoff oder Laufleistung. Ich durchsuche dann ausschließlich echte Inserate aus unserem Bestand.",
      suggestions: EXAMPLES.slice(0, 3),
    },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const mutation = useMutation({
    mutationFn: async (message: string) => {
      const { data } = await api.post<AiChatResponse>("/ai/chat", {
        message,
        conversation_id: conversationId,
      });
      return data;
    },
    onSuccess: (data) => {
      setConversationId(data.conversation_id);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: data.reply,
          vehicles: data.vehicles,
          criteria: data.criteria,
          provider: data.provider,
          suggestions: data.suggestions,
        },
      ]);
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, mutation.isPending]);

  const send = (text: string) => {
    const value = text.trim();
    if (!value || mutation.isPending) return;
    setMessages((current) => [...current, { role: "user", text: value }]);
    setInput("");
    mutation.mutate(value);
  };

  return (
    <>
      <PageHeader
        eyebrow="AUTOVIA AI"
        title="Fragen Sie einfach. Wir finden das passende Auto."
        description="Unsere KI übersetzt Ihre Wünsche in echte Datenbankabfragen. Sie erhalten ausschließlich verfügbare Inserate – nie erfundene Fahrzeuge."
      />

      <div className="container py-10">
        <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="surface flex h-[min(75vh,760px)] min-h-[560px] w-full min-w-0 flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-silver-300 bg-navy-900 px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-steel/20 text-steel-300">
                  <Bot className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">AUTOVIA AI</p>
                  <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Verbunden mit Fahrzeugdatenbank
                  </p>
                </div>
              </div>
              <Badge tone="outline" className="border-white/20 text-silver-400">Beratung</Badge>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto bg-light/50 px-4 py-6 sm:px-6">
              {messages.map((message, index) => (
                <div key={index} className={message.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className={message.role === "user" ? "max-w-[85%] sm:max-w-[75%]" : "w-full max-w-[92%]"}>
                    <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium text-silver-600">
                      {message.role === "assistant" ? <Bot className="h-3.5 w-3.5 text-steel" /> : <UserIcon className="h-3.5 w-3.5" />}
                      {message.role === "assistant" ? "AUTOVIA AI" : "Sie"}
                      {message.role === "assistant" && message.provider === "openai" && (
                        <span className="rounded-sm bg-steel/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-steel-700">KI</span>
                      )}
                    </div>
                    <div
                      className={
                        message.role === "user"
                          ? "rounded-lg rounded-br-sm bg-steel px-4 py-3 text-sm leading-relaxed text-white"
                          : "rounded-lg rounded-bl-sm border border-silver-500/35 bg-white px-4 py-3 text-sm leading-relaxed text-navy-800 shadow-card"
                      }
                    >
                      <p className="whitespace-pre-line">{message.text}</p>
                      {message.criteria && Object.values(message.criteria).some(Boolean) && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {Object.entries(message.criteria)
                            .filter(([key, value]) => key !== "query" && value !== null && value !== undefined && value !== "")
                            .map(([key, value]) => (
                              <span key={key} className="rounded-sm border border-silver-300 bg-light px-2 py-0.5 text-[10px] text-silver-600">
                                {criteriaLabel(key)}: {String(value)}
                              </span>
                            ))}
                        </div>
                      )}
                      {message.vehicles && message.vehicles.length > 0 && (
                        <div className="mt-4 space-y-2">
                          {message.vehicles.map((vehicle) => (
                            <div key={vehicle.id} className="flex items-center gap-3 rounded-md border border-silver-300 bg-light p-2.5">
                              <Link to={`/fahrzeuge/${vehicle.id}`} className="shrink-0">
                                <VehicleImage src={vehicle.primary_image} alt={vehicle.title} className="h-14 w-20 rounded-sm" />
                              </Link>
                              <div className="min-w-0 flex-1">
                                <Link to={`/fahrzeuge/${vehicle.id}`} className="block truncate text-xs font-semibold text-navy-900 hover:text-steel-700">
                                  {vehicle.title}
                                </Link>
                                <p className="mt-0.5 truncate text-[10px] text-silver-600">
                                  {vehicle.fuel_type} · {vehicle.power_ps} PS · {formatKm(vehicle.mileage_km)}
                                </p>
                              </div>
                              <div className="shrink-0 text-right">
                                <p className="text-xs font-semibold text-navy-900">{formatPrice(vehicle.price)}</p>
                                <div className="mt-1 flex justify-end gap-1">
                                  <CompareButton vehicleId={vehicle.id} />
                                  <Link to={`/fahrzeuge/${vehicle.id}`} aria-label="Fahrzeug öffnen" className="flex h-8 w-8 items-center justify-center rounded-md border border-silver-500/60 bg-white text-steel-700 hover:border-steel">
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </Link>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {message.suggestions && message.suggestions.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {message.suggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => send(suggestion)}
                              className="rounded-full border border-steel/30 bg-steel/5 px-3 py-1.5 text-[11px] font-medium text-steel-700 transition hover:bg-steel/15"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-2 text-[10px] text-silver-600">
                      Die Angaben stammen aus Inseraten und können abweichen. Keine verbindliche Beratung.
                    </div>
                  </div>
                </div>
              ))}

              {mutation.isPending && (
                <div className="flex justify-start">
                  <div className="rounded-lg rounded-bl-sm border border-silver-500/35 bg-white px-4 py-3 text-sm text-silver-600">
                    <Loader2 className="inline h-4 w-4 animate-spin text-steel" /> Ich durchsuche den Fahrzeugbestand …
                  </div>
                </div>
              )}

              {mutation.isError && (
                <div className="mx-auto max-w-md rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-xs text-red-700">
                  {getApiError(mutation.error)}
                  <button type="button" onClick={() => mutation.mutate(messages.filter((m) => m.role === "user").at(-1)?.text ?? "")} className="ml-2 underline">
                    Erneut versuchen
                  </button>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form
              className="border-t border-silver-300 bg-white p-4"
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
            >
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      send(input);
                    }
                  }}
                  placeholder="Ihre Frage zu Fahrzeugen …"
                  rows={2}
                  maxLength={2000}
                  className="max-h-32 min-h-[48px] flex-1 resize-none rounded-md border border-silver-500/70 bg-light px-3.5 py-3 text-sm text-navy-900 placeholder:text-silver-600 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
                  aria-label="Nachricht an AUTOVIA AI"
                />
                <Button type="submit" disabled={!input.trim() || mutation.isPending} aria-label="Nachricht senden" className="h-12 w-12 shrink-0 px-0">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 text-center text-[10px] text-silver-600">Enter zum Senden · Shift+Enter für neue Zeile · Antworten können Fehler enthalten.</p>
            </form>
          </div>

          <aside className="min-w-0 space-y-5">
            <div className="surface p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-steel" />
                <h3 className="font-display text-base font-semibold text-navy-900">Beispielfragen</h3>
              </div>
              <div className="mt-4 space-y-2">
                {EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => send(example)}
                    disabled={mutation.isPending}
                    className="w-full rounded-md border border-silver-300 bg-light p-3 text-left text-xs leading-relaxed text-navy-800 transition hover:border-steel/50 hover:bg-steel/5 disabled:opacity-50"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-navy-900/10 bg-navy-900 p-5 text-white">
              <Bot className="h-5 w-5 text-steel-300" />
              <h3 className="mt-3 font-display text-base font-semibold">Nur echte Inserate</h3>
              <p className="mt-2 text-xs leading-relaxed text-silver-400">
                Die KI kann nur Fahrzeuge empfehlen, die tatsächlich in unserer Datenbank vorhanden sind. Antworten werden auf Wunsch von einem Sprachmodell formuliert – die Fahrzeugdaten stammen immer aus dem Katalog.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

function criteriaLabel(key: string): string {
  const labels: Record<string, string> = {
    manufacturer: "Marke", model: "Modell", body_type: "Karosserie", fuel_type: "Kraftstoff",
    transmission: "Getriebe", condition: "Zustand", price_min: "Preis ab", price_max: "Preis bis",
    mileage_max: "km bis", year_min: "Baujahr ab", power_min: "Leistung ab", city: "Stadt",
  };
  return labels[key] ?? key;
}
