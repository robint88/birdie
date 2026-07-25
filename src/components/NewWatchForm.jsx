"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import PlaceAutocomplete from "@/components/PlaceAutocomplete";
import { PaperPlane } from "@/components/Logo";

const labelClass = "block text-sm font-semibold text-ink mb-1.5";
const inputClass =
  "w-full rounded-2xl border border-sky-100 bg-cream/50 px-4 py-3 text-ink outline-none transition focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100";

// Default the departure to a month out, so the form is never submitted with a
// past date.
function defaultDepartureDate() {
  const start = new Date();
  start.setMonth(start.getMonth() + 1);
  return start.toISOString().slice(0, 10);
}

export default function NewWatchForm() {
  const router = useRouter();

  // Selected places (airport or city). Start empty — the user types to search.
  // null whenever a field is edited but not yet picked from the suggestions.
  const [fromPlace, setFromPlace] = useState(null);
  const [toPlace, setToPlace] = useState(null);

  const [form, setForm] = useState({
    tripType: "oneway",
    departureDate: defaultDepartureDate(),
    flexDays: 3,
    tripDurationDays: 14,
    durationFlexDays: 2,
    maxPrice: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isReturn = form.tripType === "return";

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    if (!fromPlace || !toPlace) {
      setError("Please pick a place from the suggestions for both fields.");
      return;
    }
    if (fromPlace.iata === toPlace.iata) {
      setError("Departure and destination need to be different places.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/watches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          departureCity: fromPlace.name,
          departureIata: fromPlace.iata,
          destinationCity: toPlace.name,
          destinationIata: toPlace.iata,
          departureDate: form.departureDate,
          flexDays: Number(form.flexDays),
          tripDurationDays: isReturn ? Number(form.tripDurationDays) : null,
          durationFlexDays: Number(form.durationFlexDays),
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

        {/* Route — live autocomplete: pick a city (all airports) or a specific
            airport for each end. */}
        <div className="grid gap-5 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <PlaceAutocomplete
            label="Flying from"
            onSelect={setFromPlace}
            placeholder="Type a departure city or airport"
          />
          <div className="hidden pb-3 sm:block">
            <PaperPlane className="h-6 w-6" />
          </div>
          <PlaceAutocomplete
            label="Flying to"
            onSelect={setToPlace}
            placeholder="Type a destination city or airport"
          />
        </div>

        {/* Outbound: a single target date + how flexible around it */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="departureDate">
              Departure date
            </label>
            <input
              id="departureDate"
              type="date"
              className={inputClass}
              value={form.departureDate}
              onChange={set("departureDate")}
            />
          </div>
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
        </div>

        {/* Return: a trip length in days, not a second date. The return is
            searched relative to whichever outbound date is being tried. */}
        {isReturn && (
          <div className="grid gap-5 rounded-2xl bg-sky-50/60 p-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="tripDuration">
                Trip length (days away)
              </label>
              <input
                id="tripDuration"
                type="number"
                min="1"
                max="90"
                step="1"
                inputMode="numeric"
                placeholder="14"
                className={inputClass}
                value={form.tripDurationDays}
                onChange={set("tripDurationDays")}
                onWheel={(e) => e.currentTarget.blur()}
                required={isReturn}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="durationFlex">
                Length flexibility:{" "}
                <span className="text-sky-600">±{form.durationFlexDays}</span>
              </label>
              <input
                id="durationFlex"
                type="range"
                min="0"
                max="5"
                step="1"
                className="mt-3 w-full accent-coral"
                value={form.durationFlexDays}
                onChange={set("durationFlexDays")}
              />
            </div>
          </div>
        )}

        {/* Max price */}
        <div>
          <label className={labelClass} htmlFor="price">
            Max price (GBP)
          </label>
          <div className="relative sm:max-w-xs">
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
              // Stop a mouse-wheel scroll (while focused) from silently
              // ticking the value up/down — the classic type=number footgun
              // that let "2000" drift to "1998" before submit.
              onWheel={(e) => e.currentTarget.blur()}
              required
            />
          </div>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-soft">
            Tip: be realistic - a return to Tokyo from London for £50 won't
            happen, but £450 might. Long-haul return fares are usually a few
            hundred pounds even at their cheapest.
          </p>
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
