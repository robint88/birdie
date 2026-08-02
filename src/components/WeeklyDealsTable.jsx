"use client";

import Link from "next/link";
import { useState } from "react";
import { formatMoney } from "@/lib/format";

export default function WeeklyDealsTable({ cheapestPrices, percentageDeals, week }) {
  const [cheapestSort, setCheapestSort] = useState({ column: "price", direction: "asc" });
  const [percentageSort, setPercentageSort] = useState({ column: "percentage", direction: "desc" });

  const sortCheapest = (col) => {
    if (cheapestSort.column === col) {
      setCheapestSort({ column: col, direction: cheapestSort.direction === "asc" ? "desc" : "asc" });
    } else {
      setCheapestSort({ column: col, direction: col === "price" ? "asc" : "desc" });
    }
  };

  const sortPercentage = (col) => {
    if (percentageSort.column === col) {
      setPercentageSort({ column: col, direction: percentageSort.direction === "asc" ? "desc" : "asc" });
    } else {
      setPercentageSort({ column: col, direction: "desc" });
    }
  };

  const sortedCheapest = [...cheapestPrices].sort((a, b) => {
    let aVal, bVal;
    if (cheapestSort.column === "price") {
      aVal = a.pricePence;
      bVal = b.pricePence;
    } else if (cheapestSort.column === "date") {
      aVal = new Date(a.checkedAt).getTime();
      bVal = new Date(b.checkedAt).getTime();
    } else {
      return 0;
    }
    return cheapestSort.direction === "asc" ? aVal - bVal : bVal - aVal;
  });

  const sortedPercentage = [...percentageDeals].sort((a, b) => {
    let aVal, bVal;
    if (percentageSort.column === "percentage") {
      aVal = a.percentageBelow;
      bVal = b.percentageBelow;
    } else if (percentageSort.column === "price") {
      aVal = a.pricePence;
      bVal = b.pricePence;
    } else {
      return 0;
    }
    return percentageSort.direction === "asc" ? aVal - bVal : bVal - aVal;
  });

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-GB", { year: "2-digit", month: "2-digit", day: "2-digit" });
  };

  return (
    <div className="space-y-8">
      {/* Cheapest absolute prices */}
      <div>
        <h3 className="text-lg font-semibold text-ink mb-2">Cheapest absolute prices</h3>
        <p className="text-sm text-ink-soft mb-4">
          Top {cheapestPrices.length} lowest raw prices found this week, regardless of route or average.
        </p>
        {cheapestPrices.length === 0 ? (
          <p className="text-sm text-ink-soft">No price checks this week.</p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-sky-50 bg-white shadow-soft">
            <table className="w-full text-sm">
              <thead className="border-b border-sky-50">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Route
                  </th>
                  <th className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Trip Type
                  </th>
                  <th
                    onClick={() => sortCheapest("price")}
                    className="text-right py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide cursor-pointer hover:bg-sky-100 transition-colors"
                  >
                    Price {cheapestSort.column === "price" && (cheapestSort.direction === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    onClick={() => sortCheapest("date")}
                    className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide cursor-pointer hover:bg-sky-100 transition-colors"
                  >
                    Found {cheapestSort.column === "date" && (cheapestSort.direction === "asc" ? "↑" : "↓")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50">
                {sortedCheapest.map((deal, idx) => (
                  <tr key={`${idx}-${deal.route}-${deal.checkedAt}`}>
                    <td className="py-2 px-3 text-ink font-medium">
                      {deal.departureIata} → {deal.destinationIata}
                    </td>
                    <td className="py-2 px-3 text-ink">
                      {deal.tripType === "return" ? "Round-trip" : "One-way"}
                    </td>
                    <td className="py-2 px-3 text-right text-ink font-semibold">
                      {formatMoney(deal.pricePence, "GBP")}
                    </td>
                    <td className="py-2 px-3 text-left text-sm">
                      <Link href={`/admin/flight/${deal.id}`} className="text-coral hover:underline font-medium">
                        {formatDate(deal.checkedAt)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Best percentage deals */}
      <div>
        <h3 className="text-lg font-semibold text-ink mb-2">Best % below average</h3>
        <p className="text-sm text-ink-soft mb-4">
          Prices found {cheapestPrices.length > 0 ? "this week" : "this week"} on routes with enough historical data (≥5 checks). Sorted by percentage below that route's average.
        </p>
        {percentageDeals.length === 0 ? (
          <p className="text-sm text-ink-soft">
            No deals found this week for routes with sufficient data.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-sky-50 bg-white shadow-soft">
            <table className="w-full text-sm">
              <thead className="border-b border-sky-50">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Route
                  </th>
                  <th className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Trip Type
                  </th>
                  <th
                    onClick={() => sortPercentage("price")}
                    className="text-right py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide cursor-pointer hover:bg-sky-100 transition-colors"
                  >
                    Price {percentageSort.column === "price" && (percentageSort.direction === "asc" ? "↑" : "↓")}
                  </th>
                  <th
                    onClick={() => sortPercentage("percentage")}
                    className="text-right py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide cursor-pointer hover:bg-sky-100 transition-colors"
                  >
                    % Below Avg {percentageSort.column === "percentage" && (percentageSort.direction === "asc" ? "↑" : "↓")}
                  </th>
                  <th className="text-left py-2 px-3 font-semibold text-ink-soft text-xs uppercase tracking-wide">
                    Found
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-50">
                {sortedPercentage.map((deal, idx) => (
                  <tr key={`${idx}-${deal.route}-${deal.checkedAt}`}>
                    <td className="py-2 px-3 text-ink font-medium">
                      {deal.departureIata} → {deal.destinationIata}
                    </td>
                    <td className="py-2 px-3 text-ink">
                      {deal.tripType === "return" ? "Round-trip" : "One-way"}
                    </td>
                    <td className="py-2 px-3 text-right text-ink font-semibold">
                      {formatMoney(deal.pricePence, "GBP")}
                    </td>
                    <td className="py-2 px-3 text-right text-green-pastel font-semibold">
                      {deal.percentageBelow.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-left text-sm">
                      <Link href={`/admin/flight/${deal.id}`} className="text-coral hover:underline font-medium">
                        {formatDate(deal.checkedAt)}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
