// Standalone smoke test for the Duffel client — run this before wiring flight
// search into the cron job.
//
//   node --env-file=.env scripts/test-duffel.js
//
// It runs the brief's canonical example: Manchester -> Tokyo, next month,
// ±3 days flexible, and prints the cheapest fare found by looping Duffel offer
// requests across the window. Requires DUFFEL_API_TOKEN in your .env — or set
// MOCK_FLIGHTS=1 to try it with deterministic fake fares (no token needed).

import { searchCheapestFlight, searchWindow } from "../src/lib/duffel.js";
import { formatMoney, formatDate } from "../src/lib/format.js";

async function main() {
  // "sometime next month" as a simple, always-valid window.
  const now = new Date();
  const earliest = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const latest = new Date(now.getFullYear(), now.getMonth() + 1, 28);

  const { from, to } = searchWindow({
    earliestDate: earliest,
    latestDate: latest,
    flexDays: 3,
  });

  console.log(
    `Searching MAN -> TYO between ${from.toDateString()} and ${to.toDateString()} (looping per date) ...\n`
  );

  const result = await searchCheapestFlight({
    flyFrom: "MAN",
    flyTo: "TYO",
    dateFrom: from,
    dateTo: to,
    currency: "GBP",
  });

  if (!result) {
    console.log("No flights found in that window.");
    return;
  }

  console.log("Cheapest fare found:");
  console.log(`  Route:   ${result.cityFrom} (${result.flyFrom}) -> ${result.cityTo} (${result.flyTo})`);
  console.log(`  Price:   ${formatMoney(result.price * 100, result.currency)}`);
  console.log(`  Departs: ${formatDate(result.departDate)}  (raw: ${result.departDate})`);
  console.log(`  Airlines:${result.airlines.join(", ")}`);
}

main().catch((err) => {
  console.error("\nTest failed:", err.message);
  process.exit(1);
});
