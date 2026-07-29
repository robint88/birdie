"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";

function num(n) {
  return (n ?? 0).toLocaleString("en-GB");
}

export default function RouteAveragesTable({ routeAverages }) {
  const [filter, setFilter] = useState("all");

  const filtered =
    filter === "all"
      ? routeAverages
      : routeAverages.filter((r) => r.tripType === filter);

  return (
    <>
      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            filter === "all"
              ? "bg-sky-500 text-white"
              : "bg-sky-100 text-sky-600 hover:bg-sky-200"
          }`}
        >
          All trips ({routeAverages.length})
        </button>
        <button
          onClick={() => setFilter("one-way")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            filter === "one-way"
              ? "bg-sky-500 text-white"
              : "bg-sky-100 text-sky-600 hover:bg-sky-200"
          }`}
        >
          One-way ({routeAverages.filter((r) => r.tripType === "one-way").length})
        </button>
        <button
          onClick={() => setFilter("return")}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            filter === "return"
              ? "bg-sky-500 text-white"
              : "bg-sky-100 text-sky-600 hover:bg-sky-200"
          }`}
        >
          Round-trip ({routeAverages.filter((r) => r.tripType === "return").length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-ink-soft">
          No route data for this trip type.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-sky-50">
              <tr>
                <th className="text-left py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                  Route
                </th>
                <th className="text-left py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                  Trip Type
                </th>
                <th className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                  Avg Price
                </th>
                <th className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                  Data Points
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {filtered.map((route) => (
                <tr key={`${route.departureIata}-${route.destinationIata}-${route.tripType}`}>
                  <td className="py-2 px-2 text-ink font-medium">
                    {route.departureIata} → {route.destinationIata}
                  </td>
                  <td className="py-2 px-2 text-ink">
                    {route.tripType === "return" ? "Round-trip" : "One-way"}
                  </td>
                  <td className="py-2 px-2 text-right text-ink font-semibold">
                    {formatMoney(route.averagePricePence, "GBP")}
                  </td>
                  <td className="py-2 px-2 text-right text-ink-soft">
                    {num(route.count)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
