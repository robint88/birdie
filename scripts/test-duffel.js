// Standalone smoke test for the Duffel client — run this before wiring flight
// search into the cron job.
//
//   node --env-file=.env scripts/test-duffel.js
//
// It runs the brief's canonical example: Manchester -> Tokyo, next month,
// departure ±3 days, both one-way and as a ~14-day return trip, and prints the
// cheapest fare found by looping Duffel offer requests. Requires DUFFEL_API_TOKEN
// in your .env — or set MOCK_FLIGHTS=1 for deterministic fake fares (no token).

import { searchCheapestFlight, searchWindow } from "../src/lib/duffel.js";
import { formatMoney, formatDate } from "../src/lib/format.js";

function print(title, result) {
  console.log(title);
  if (!result) {
    console.log("  No flights found in that window.\n");
    return;
  }
  console.log(
    `  Route:    ${result.cityFrom} (${result.flyFrom}) -> ${result.cityTo} (${result.flyTo})`
  );
  console.log(`  Price:    ${formatMoney(result.price * 100, result.currency)}`);
  console.log(`  Departs:  ${formatDate(result.departDate)}`);
  if (result.returnDate) {
    console.log(`  Returns:  ${formatDate(result.returnDate)}`);
  }
  console.log(`  Airlines: ${result.airlines.join(", ")}\n`);
}

async function main() {
  // A single target departure date next month, ±3 days flexible.
  const now = new Date();
  const departureDate = new Date(now.getFullYear(), now.getMonth() + 1, 15);
  const { from, to } = searchWindow({ departureDate, flexDays: 3 });

  console.log(
    `Searching MAN -> TYO, departing around ${from.toDateString()}–${to.toDateString()} (looping per date) ...\n`
  );

  // One-way.
  print(
    "One-way, cheapest fare:",
    await searchCheapestFlight({
      flyFrom: "MAN",
      flyTo: "TYO",
      dateFrom: from,
      dateTo: to,
      currency: "GBP",
    })
  );

  // Return: ~14 days away, ±2 on the length. Return is coupled to each outbound.
  print(
    "Return (~14 days away, ±2), cheapest fare:",
    await searchCheapestFlight({
      flyFrom: "MAN",
      flyTo: "TYO",
      dateFrom: from,
      dateTo: to,
      tripDurationDays: 14,
      durationFlexDays: 2,
      currency: "GBP",
    })
  );
}

main().catch((err) => {
  console.error("\nTest failed:", err.message);
  process.exit(1);
});
