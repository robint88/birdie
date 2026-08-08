"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DealForm({ deal = null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    departureCity: deal?.departureCity || "",
    departureIata: deal?.departureIata || "",
    departureAirportName: deal?.departureAirportName || "",
    destinationCity: deal?.destinationCity || "",
    destinationIata: deal?.destinationIata || "",
    destinationAirportName: deal?.destinationAirportName || "",
    airline: deal?.airline || "",
    outboundDate: deal?.outboundDate ? deal.outboundDate.split("T")[0] : "",
    outboundTime: deal?.outboundTime || "",
    returnDate: deal?.returnDate ? deal.returnDate.split("T")[0] : "",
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

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Departure City
          </label>
          <input
            type="text"
            name="departureCity"
            value={form.departureCity}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Departure IATA
          </label>
          <input
            type="text"
            name="departureIata"
            value={form.departureIata}
            onChange={handleChange}
            maxLength="3"
            className="w-full rounded border border-border px-3 py-2 text-sm uppercase"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1">
          Departure Airport Name (e.g. "London Heathrow")
        </label>
        <input
          type="text"
          name="departureAirportName"
          value={form.departureAirportName}
          onChange={handleChange}
          placeholder="e.g., London Heathrow, Paris Charles de Gaulle"
          className="w-full rounded border border-border px-3 py-2 text-sm"
          required
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Destination City
          </label>
          <input
            type="text"
            name="destinationCity"
            value={form.destinationCity}
            onChange={handleChange}
            className="w-full rounded border border-border px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-foreground mb-1">
            Destination IATA
          </label>
          <input
            type="text"
            name="destinationIata"
            value={form.destinationIata}
            onChange={handleChange}
            maxLength="3"
            className="w-full rounded border border-border px-3 py-2 text-sm uppercase"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-foreground mb-1">
          Destination Airport Name (e.g. "Paris Charles de Gaulle")
        </label>
        <input
          type="text"
          name="destinationAirportName"
          value={form.destinationAirportName}
          onChange={handleChange}
          placeholder="e.g., Paris Charles de Gaulle, Barcelona El Prat"
          className="w-full rounded border border-border px-3 py-2 text-sm"
          required
        />
      </div>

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
