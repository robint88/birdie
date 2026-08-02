"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/format";

function formatTravelDates(dates, priceCheckId) {
  if (!dates || !dates.startDate) return "-";
  const start = new Date(dates.startDate);
  const startStr = start.toLocaleDateString("en-GB", { year: "2-digit", month: "2-digit", day: "2-digit" });
  let dateStr = startStr;
  if (dates.endDate) {
    const end = new Date(dates.endDate);
    const endStr = end.toLocaleDateString("en-GB", { year: "2-digit", month: "2-digit", day: "2-digit" });
    dateStr = `${startStr} - ${endStr}`;
  }

  if (priceCheckId) {
    return <Link href={`/admin/flight/${priceCheckId}`} className="text-coral hover:underline font-medium">{dateStr}</Link>;
  }
  return dateStr;
}

function num(n) {
  return (n ?? 0).toLocaleString("en-GB");
}

function calculateSummary(routes) {
  if (routes.length === 0) {
    return { avgOfAvgs: 0, avgOfLowest: 0, savingsPence: 0, savingsPercent: 0 };
  }

  // Calculate average prices for display
  const totalAvg = routes.reduce((sum, r) => sum + r.averagePricePence, 0);
  const avgOfAvgs = Math.round(totalAvg / routes.length);

  const totalLowest = routes.reduce((sum, r) => sum + (r.lowestPricePence ?? 0), 0);
  const avgOfLowest = Math.round(totalLowest / routes.length);

  const savingsPence = avgOfAvgs - avgOfLowest;

  // Calculate savings percentage correctly: average the individual route percentages,
  // not derive a percentage from averaged raw values. This treats every route equally
  // regardless of price level (e.g., a £60→£25 route (58% off) gets same weight as
  // a £1000→£600 route (40% off), rather than being drowned out by the price difference).
  const routePercentages = routes
    .filter(r => r.averagePricePence > 0)
    .map(r => {
      const lowestPrice = r.lowestPricePence ?? r.averagePricePence;
      return ((r.averagePricePence - lowestPrice) / r.averagePricePence) * 100;
    });

  const savingsPercent =
    routePercentages.length > 0
      ? Math.round((routePercentages.reduce((sum, p) => sum + p, 0) / routePercentages.length) * 100) / 100
      : 0;

  return { avgOfAvgs, avgOfLowest, savingsPence, savingsPercent };
}

function calculateAverageSavingsPercent(routes) {
  if (routes.length === 0) return 0;

  const routePercentages = routes
    .filter(r => r.averagePricePence > 0)
    .map(r => calculateSavingsPercent(r));

  return routePercentages.length > 0
    ? Math.round((routePercentages.reduce((sum, p) => sum + p, 0) / routePercentages.length) * 100) / 100
    : 0;
}

function calculateSavingsPercent(route) {
  const lowestPrice = route.lowestPricePence ?? route.averagePricePence;
  return route.averagePricePence > 0
    ? ((route.averagePricePence - lowestPrice) / route.averagePricePence) * 100
    : 0;
}

export default function RouteAveragesTable({ routeAverages }) {
  const [filter, setFilter] = useState("all");
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState("asc");

  const filtered =
    filter === "all"
      ? routeAverages
      : routeAverages.filter((r) => r.tripType === filter);

  const sorted = (() => {
    let result = [...filtered];
    if (sortColumn === "savings") {
      result.sort((a, b) => {
        const savingsA = calculateSavingsPercent(a);
        const savingsB = calculateSavingsPercent(b);
        return sortDirection === "desc" ? savingsB - savingsA : savingsA - savingsB;
      });
    }
    return result;
  })();

  const handleSavingsHeaderClick = () => {
    if (sortColumn === "savings") {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn("savings");
      setSortDirection("desc");
    }
  };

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
        <>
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
                    Lowest Price
                  </th>
                  <th className="text-left py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Lowest Price Travel Dates
                  </th>
                  <th className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Avg Price
                  </th>
                  <th
                    onClick={handleSavingsHeaderClick}
                    className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide cursor-pointer hover:bg-sky-100 transition-colors"
                  >
                    Savings % {sortColumn === "savings" && (sortDirection === "desc" ? "↓" : "↑")}
                  </th>
                  <th className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Data Points
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50">
                {sorted.map((route) => (
                  <tr key={`${route.departureIata}-${route.destinationIata}-${route.tripType}`}>
                    <td className="py-2 px-2 text-ink font-medium">
                      {route.departureIata} → {route.destinationIata}
                    </td>
                    <td className="py-2 px-2 text-ink">
                      {route.tripType === "return" ? "Round-trip" : "One-way"}
                    </td>
                    <td className="py-2 px-2 text-right text-ink font-semibold">
                      {route.lowestPricePence
                        ? formatMoney(route.lowestPricePence, "GBP")
                        : "-"}
                    </td>
                    <td className="py-2 px-2 text-left text-sm">
                      {formatTravelDates(route.lowestPriceTravelDates, route.lowestPriceCheckId)}
                    </td>
                    <td className="py-2 px-2 text-right text-ink font-semibold">
                      {formatMoney(route.averagePricePence, "GBP")}
                    </td>
                    <td className="py-2 px-2 text-right text-ink font-semibold">
                      {(() => {
                        const lowestPrice = route.lowestPricePence ?? route.averagePricePence;
                        const savingsPercent =
                          route.averagePricePence > 0
                            ? Math.round(
                                ((route.averagePricePence - lowestPrice) /
                                  route.averagePricePence) *
                                  1000
                              ) / 10
                            : 0;
                        return savingsPercent.toFixed(1) + "%";
                      })()}
                    </td>
                    <td className="py-2 px-2 text-right text-ink-soft">
                      {num(route.count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {(() => {
            const summary = calculateSummary(filtered);
            const overallSavingsPercent = calculateAverageSavingsPercent(routeAverages);
            const oneWaySavingsPercent = calculateAverageSavingsPercent(routeAverages.filter(r => r.tripType === "one-way"));
            const roundTripSavingsPercent = calculateAverageSavingsPercent(routeAverages.filter(r => r.tripType === "return"));

            return (
              <>
                <div className="mt-6 rounded-card bg-sky-50 p-4">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Avg of Lowest
                      </p>
                      <p className="mt-1 text-xl font-bold text-ink">
                        {formatMoney(summary.avgOfLowest, "GBP")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Avg of Averages
                      </p>
                      <p className="mt-1 text-xl font-bold text-ink">
                        {formatMoney(summary.avgOfAvgs, "GBP")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Avg Savings
                      </p>
                      <p className="mt-1 text-xl font-bold text-green-pastel">
                        {formatMoney(summary.savingsPence, "GBP")}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Savings %
                      </p>
                      <p className="mt-1 text-xl font-bold text-green-pastel">
                        {summary.savingsPercent}%
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-card bg-green-50 p-4">
                  <p className="text-xs font-semibold uppercase text-ink-soft mb-3">
                    Avg Savings % by Trip Type
                  </p>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Overall
                      </p>
                      <p className="mt-1 text-lg font-bold text-green-pastel">
                        {overallSavingsPercent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        One-way
                      </p>
                      <p className="mt-1 text-lg font-bold text-green-pastel">
                        {oneWaySavingsPercent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-ink-soft">
                        Round-trip
                      </p>
                      <p className="mt-1 text-lg font-bold text-green-pastel">
                        {roundTripSavingsPercent}%
                      </p>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}
    </>
  );
}
