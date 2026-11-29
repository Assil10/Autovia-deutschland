import { useMutation } from "@tanstack/react-query";
import { Calculator, Info } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/Button";
import api, { getApiError } from "@/lib/api";
import type { FinancingResult } from "@/lib/types";
import { cn, formatPrice } from "@/lib/utils";

function Field({
  label,
  suffix,
  children,
}: {
  label: string;
  suffix?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-navy-800">{label}</span>
      <div className="relative">
        {children}
        {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-silver-600">{suffix}</span>}
      </div>
    </label>
  );
}

export function FinancingCalculator({
  initialPrice,
  className,
  onRequestQuote,
}: {
  initialPrice: number;
  className?: string;
  onRequestQuote?: () => void;
}) {
  const [price, setPrice] = useState(initialPrice);
  const [downPayment, setDownPayment] = useState(Math.round(initialPrice * 0.15));
  const [rate, setRate] = useState(4.9);
  const [months, setMonths] = useState(48);
  const [result, setResult] = useState<FinancingResult | null>(null);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<FinancingResult>("/financing/calculate", {
        price: Math.max(1000, Math.round(price) || 1000),
        down_payment: Math.max(0, Math.min(Math.round(downPayment) || 0, Math.max(0, Math.round(price) - 1000))),
        annual_rate: Math.max(0, Number(rate) || 0),
        months: Math.max(6, Math.min(120, Number(months) || 48)),
      });
      return data;
    },
    onSuccess: (data) => {
      setResult(data);
      setError("");
    },
    onError: (err) => setError(getApiError(err)),
  });

  useEffect(() => {
    setPrice(initialPrice);
    setDownPayment(Math.round(initialPrice * 0.15));
  }, [initialPrice]);

  const run = mutation.mutate;
  useEffect(() => {
    const timer = window.setTimeout(() => run(), 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, downPayment, rate, months]);

  const chartData = useMemo(() => {
    if (!result) return [];
    const step = Math.max(1, Math.floor(result.schedule.length / 24));
    return result.schedule
      .filter((_, index) => index % step === 0 || index === result.schedule.length - 1)
      .map((row) => ({ month: row.month, balance: Math.round(row.balance) }));
  }, [result]);

  return (
    <div className={cn("overflow-hidden rounded-lg border border-silver-500/35 bg-white", className)}>
      <div className="flex items-center gap-3 border-b border-silver-300 px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-steel/10 text-steel-700">
          <Calculator className="h-4.5 w-4.5" />
        </span>
        <div>
          <h3 className="font-display text-base font-semibold text-navy-900">Finanzierungsrechner</h3>
          <p className="text-xs text-silver-600">Monatliche Rate unverbindlich berechnen</p>
        </div>
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-4">
          <Field label="Fahrzeugpreis" suffix="€">
            <input
              type="number"
              min={1000}
              value={price}
              onChange={(event) => setPrice(Number(event.target.value))}
              className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 pr-9 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
            />
          </Field>
          <Field label="Anzahlung" suffix="€">
            <input
              type="number"
              min={0}
              value={downPayment}
              onChange={(event) => setDownPayment(Number(event.target.value))}
              className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 pr-9 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Sollzins p. a." suffix="%">
              <input
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={rate}
                onChange={(event) => setRate(Number(event.target.value))}
                className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3.5 pr-9 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
              />
            </Field>
            <Field label="Laufzeit">
              <select
                value={months}
                onChange={(event) => setMonths(Number(event.target.value))}
                className="h-11 w-full rounded-md border border-silver-500/70 bg-white px-3 text-sm text-navy-900 focus:border-steel focus:outline-none focus:ring-2 focus:ring-steel/20"
              >
                {[12, 24, 36, 48, 60, 72, 84, 96, 120].map((value) => (
                  <option key={value} value={value}>{value} Monate</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex items-center gap-2 rounded-md bg-silver-200/70 px-3 py-2.5 text-[11px] leading-relaxed text-silver-600">
            <Info className="h-3.5 w-3.5 shrink-0 text-steel" />
            Annuitätendarlehen, Zinsbindung über die gesamte Laufzeit.
          </div>
        </div>

        <div className="rounded-md border border-silver-300 bg-light p-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-silver-600">Monatliche Rate</p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-tight text-navy-900">
            {result ? formatPrice(result.monthly_installment) : "–"}
          </p>
          <div className="mt-4 space-y-2.5 border-t border-silver-300 pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-silver-600">Darlehensbetrag</span>
              <span className="font-medium text-navy-900">{result ? formatPrice(result.loan_amount) : "–"}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-silver-600">Gesamtzins</span>
              <span className="font-medium text-navy-900">{result ? formatPrice(result.total_interest) : "–"}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-silver-600">Gesamtrückzahlung</span>
              <span className="font-medium text-navy-900">{result ? formatPrice(result.total_repayment) : "–"}</span>
            </div>
          </div>
          {chartData.length > 1 && (
            <div className="mt-4 h-28">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6685AB" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6685AB" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8EF" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 9, fill: "#93A1B3" }} tickLine={false} axisLine={false} />
                  <YAxis hide />
                  <Tooltip
                    formatter={(value: number) => [formatPrice(value), "Restschuld"]}
                    labelFormatter={(label) => `Monat ${label}`}
                    contentStyle={{ borderRadius: 6, border: "1px solid #D5DCE5", fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="balance" stroke="#4F6B8E" strokeWidth={2} fill="url(#balanceFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
          {onRequestQuote && (
            <Button className="mt-4 w-full" size="sm" onClick={onRequestQuote}>
              Finanzierungsangebot anfragen
            </Button>
          )}
        </div>
      </div>

      <p className="border-t border-silver-300 px-5 py-3 text-[11px] leading-relaxed text-silver-600">
        {result?.disclaimer ??
          "Diese Berechnung dient ausschließlich der Orientierung und ist kein verbindliches Finanzierungsangebot."}
      </p>
    </div>
  );
}
