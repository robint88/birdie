"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import { PaperPlane } from "@/components/Logo";
import { CITIES } from "@/lib/airports";

const labelClass = "block text-sm font-semibold text-ink mb-1.5";
const inputClass =
  "w-full rounded-2xl border border-sky-100 bg-cream/50 px-4 py-3 text-ink outline-none transition focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100";

// Default the travel window to a fortnight starting a month out, so the form
// is never submitted with past dates.
function defaultDates() {
  const start = new Date();
  start.setMonth(start.getMonth() + 1);
  const end = new Date(start);
  end.setDate(end.getDate() + 14);
  const back = new Date(end);
  back.setDate(back.getDate() + 7);
  const iso = (d) => d.toISOString().slice(0, 10);
  return { earliest: iso(start), latest: iso(end), returnDate: iso(back) };
}

export default function NewWatchForm() {
  const router = useRouter();
  const { earliest, latest, returnDate } = defaultDates();

  const [form, setForm] = useState({
    departureIata: "MAN",
    destinationIata: "TYO",
    tripType: "oneway",
    earliestDate: earliest,
    latestDate: latest,
    flexDays: 3,
    returnDate,
    returnFlexDays: 3,
    maxPrice: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isReturn = form.tripType === "return";

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    const departure = CITIES.find((c) => c.iata === form.departureIata);
    const destination = CITIES.find((c) => c.iata === form.destinationIata);
    if (!departure || !destination) {
      setError("Please choose both cities.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/watches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureCity: departure.city,
          departureIata: departure.iata,
          destinationCity: destination.city,
          destinationIata: destination.iata,
          earliestDate: form.earliestDate,
          latestDate: form.latestDate,
          flexDays: Number(form.flexDays),
          returnDate: isReturn ? form.returnDate : null,
          returnFlexDays: Number(form.returnFlexDays),
          maxPrice: form.maxPrice,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-7 md:p-9">
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Trip type */}
        <div className="inline-flex rounded-full border border-sky-100 bg-cream/50 p-1">
          {[
            ["oneway", "One-way"],
            ["return", "Return"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setForm({ ...form, tripType: value })}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                form.tripType === value
                  ? "bg-white text-sky-700 shadow-soft"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Route */}
        <div className="grid gap-5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <div>
            <label className={labelClass} htmlFor="from">
              Flying from
            </label>
            <select
              id="from"
              className={inputClass}
              value={form.departureIata}
              onChange={set("departureIata")}
            >
              {CITIES.map((c) => (
                <option key={c.iata} value={c.iata}>
                  {c.city} ({c.iata})
                </option>
              ))}
            </select>
          </div>
          <div className="hidden pb-3 sm:block">
            <PaperPlane className="h-6 w-6" />
          </div>
          <div>
            <label className={labelClass} htmlFor="to">
              Flying to
            </label>
            <select
              id="to"
              className={inputClass}
              value={form.destinationIata}
              onChange={set("destinationIata")}
            >
              {CITIES.map((c) => (
                <option key={c.iata} value={c.iata}>
                  {c.city} ({c.iata})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Outbound window */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="earliest">
              {isReturn ? "Earliest outbound" : "Earliest departure"}
            </label>
            <input
              id="earliest"
              type="date"
              className={inputClass}
              value={form.earliestDate}
              onChange={set("earliestDate")}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="latest">
              {isReturn ? "Latest outbound" : "Latest departure"}
            </label>
            <input
              id="latest"
              type="date"
              className={inputClass}
              value={form.latestDate}
              onChange={set("latestDate")}
            />
          </div>
        </div>

        {/* Return window (round trip only) */}
        {isReturn && (
          <div className="grid gap-5 rounded-2xl bg-sky-50/60 p-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="returnDate">
                Return around
              </label>
              <input
                id="returnDate"
                type="date"
                className={inputClass}
                value={form.returnDate}
                onChange={set("returnDate")}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="returnFlex">
                Return flexibility:{" "}
                <span className="text-sky-600">±{form.returnFlexDays}</span>
              </label>
              <input
                id="returnFlex"
                type="range"
                min="0"
                max="5"
                step="1"
                className="mt-3 w-full accent-coral"
                value={form.returnFlexDays}
                onChange={set("returnFlexDays")}
              />
            </div>
          </div>
        )}

        {/* Flex + price */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="flex">
              Flexible days either side:{" "}
              <span className="text-sky-600">±{form.flexDays}</span>
            </label>
            <input
              id="flex"
              type="range"
              min="0"
              max="5"
              step="1"
              className="mt-3 w-full accent-coral"
              value={form.flexDays}
              onChange={set("flexDays")}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="price">
              Max price (GBP)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft">
                £
              </span>
              <input
                id="price"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                placeholder="550"
                className={`${inputClass} pl-8`}
                value={form.maxPrice}
                onChange={set("maxPrice")}
                required
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-2xl bg-coral/10 px-4 py-3 text-sm font-medium text-coral-dark">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button href="/dashboard" variant="ghost" type="button">
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Setting up…" : "Start watching 🐦"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
