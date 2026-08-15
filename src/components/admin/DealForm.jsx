"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PlaceAutocomplete from "@/components/PlaceAutocomplete";

export default function DealForm({ deal = null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const formatDateForInput = (dateValue) => {
    if (!dateValue) return "";
    const date = new Date(dateValue);
    return date.toISOString().split("T")[0];
  };

  const [form, setForm] = useState({
    departureCity: deal?.departureCity || "",
    departureIata: deal?.departureIata || "",
    departureAirportName: deal?.departureAirportName || "",
    destinationCity: deal?.destinationCity || "",
    destinationIata: deal?.destinationIata || "",
    destinationAirportName: deal?.destinationAirportName || "",
    airline: deal?.airline || "",
    outboundDate: formatDateForInput(deal?.outboundDate),
    outboundTime: deal?.outboundTime || "",
    returnDate: formatDateForInput(deal?.returnDate),
    returnTime: deal?.returnTime || "",
    pricePence: deal?.pricePence ? (deal.pricePence / 100).toFixed(2) : "",
    tripType: deal?.tripType || "return",
    note: deal?.note || "",
    directAirlineUrl: deal?.directAirlineUrl || "",
    visibility: deal?.visibility || "public",
    isActive: deal?.isActive !== false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        ...form,
        pricePence: Math.round(parseFloat(form.pricePence) * 100),
      };

      const method = deal ? "PATCH" : "POST";
      const url = deal ? `/api/deals/${deal.id}` : "/api/deals";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save deal");
      }

      router.refresh();
      if (!deal) {
        setForm({
          departureCity: "",
          departureIata: "",
          departureAirportName: "",
          destinationCity: "",
          destinationIata: "",
          destinationAirportName: "",
          airline: "",
          outboundDate: "",
          outboundTime: "",
          returnDate: "",
          returnTime: "",
          pricePence: "",
          tripType: "return",
          note: "",
          directAirlineUrl: "",
          visibility: "public",
          isActive: true,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-5">
      {error && (
        <div className="rounded bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <PlaceAutocomplete
        label="Departure Airport"
        initial={
          form.departureCity && form.departureIata
            ? {
                id: `${form.departureIata}`,
                name: form.departureAirportName || form.departureCity,
                iata: form.departureIata,
                cityName: form.departureCity,
              }
            : null
        }
        onSelect={(place) => {
          if (place) {
            setForm({
              ...form,
              departureCity: place.cityName || place.name,
              departureIata: place.iata,
              departureAirportName: place.name,
            });
          } else {
            setForm({
              ...form,
              departureCity: "",
              departureIata: "",
              departureAirportName: "",
            });
          }
        }}
      />

      <PlaceAutocomplete
        label="Destination Airport"
        initial={
          form.destinationCity && form.destinationIata
            ? {
                id: `${form.destinationIata}`,
                name: form.destinationAirportName || form.destinationCity,
                iata: form.destinationIata,
                cityName: form.destinationCity,
              }
            : null
        }
        onSelect={(place) => {
          if (place) {
            setForm({
              ...form,
              destinationCity: place.cityName || place.name,
              destinationIata: place.iata,
              destinationAirportName: place.name,
            });
          } else {
            setForm({
              ...form,
              destinationCity: "",
              destinationIata: "",
              destinationAirportName: "",
            });
          }
        }}
      />

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1">
          Airline
        </label>
        <input
          type="text"
          name="airline"
          value={form.airline}
          onChange={handleChange}
          className="w-full rounded border border-border px-3 py-2 text-sm"
          required
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Outbound Date
          </label>
          <input
            type="date"
            name="outboundDate"
            value={form.outboundDate}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Outbound Time (HH:mm, optional)
          </label>
          <input
            type="time"
            name="outboundTime"
            value={form.outboundTime}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Return Date (optional, leave blank for one-way)
          </label>
          <input
            type="date"
            name="returnDate"
            value={form.returnDate}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Return Time (HH:mm, optional)
          </label>
          <input
            type="time"
            name="returnTime"
            value={form.returnTime}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Price (GBP)
          </label>
          <input
            type="number"
            name="pricePence"
            value={form.pricePence}
            onChange={handleChange}
            step="0.01"
            className="w-full rounded border border-border px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Trip Type
          </label>
          <select
            name="tripType"
            value={form.tripType}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
            required
          >
            <option value="one-way">One-way</option>
            <option value="return">Return</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1">
          Note (optional)
        </label>
        <input
          type="text"
          name="note"
          value={form.note}
          onChange={handleChange}
          placeholder="e.g., Great connection, early arrival"
          className="w-full rounded border border-border px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1">
          Direct Airline Booking URL (optional)
        </label>
        <input
          type="url"
          name="directAirlineUrl"
          value={form.directAirlineUrl}
          onChange={handleChange}
          placeholder="https://..."
          className="w-full rounded border border-border px-3 py-2 text-sm"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Visibility
          </label>
          <select
            name="visibility"
            value={form.visibility}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
          >
            <option value="public">Public</option>
            <option value="subscribers-only">Subscribers Only</option>
          </select>
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isActive"
              checked={form.isActive}
              onChange={handleChange}
              className="rounded"
            />
            <span className="font-semibold text-foreground">Active</span>
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded bg-sky text-sky-foreground py-2 px-4 font-semibold transition-all hover:shadow-lg disabled:opacity-60"
      >
        {loading ? "Saving..." : deal ? "Update Deal" : "Create Deal"}
      </button>
    </form>
  );
}
