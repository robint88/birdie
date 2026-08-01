// End-to-end mock test for full flight-detail capture, run WITHOUT a database:
//
//   MOCK_FLIGHTS=1 node --import ./scripts/alias.register.mjs scripts/test-details.js
//
// It walks the real flow — "create watch" (a demo Watch object) -> "run cron"
// (real searchCheapestFlight in mock mode) -> store (build lastResult + Alert
// exactly as checkWatches does) -> show what the dashboard card, the detail page
// and the email would contain. It then ASSERTS that the dashboard/detail carry
// full flight details while the email stays deliberately high-level.

import { searchCheapestFlight, searchWindow } from "../src/lib/duffel.js";
import { buildAlertEmail } from "../src/lib/email.js";
import {
  formatMoney,
  formatDate,
  formatTime,
  formatDuration,
} from "../src/lib/format.js";

const watch = {
  id: "wch_demo",
  userId: "usr_demo",
  departureCity: "Manchester",
  departureIata: "MAN",
  destinationCity: "Tokyo",
  destinationIata: "TYO",
  departureDate: new Date("2026-09-15T00:00:00Z"),
  flexDays: 3,
  tripDurationDays: 14,
  durationFlexDays: 2,
  maxPrice: 120000, // £1200 in pence — high enough that the return trip matches
  currency: "GBP",
};

function fail(msg) {
  console.error(`\n❌ ASSERTION FAILED: ${msg}`);
  process.exitCode = 1;
}

function assertIncludes(haystack, needle, label) {
  if (!haystack.includes(needle)) fail(`${label}: expected to find "${needle}"`);
}
function assertExcludes(haystack, needle, label) {
  if (needle && haystack.includes(needle))
    fail(`${label}: should NOT contain "${needle}"`);
}

async function main() {
  // --- "run cron": real search in mock mode --------------------------------
  const { from, to } = searchWindow(watch);
  const result = await searchCheapestFlight({
    flyFrom: watch.departureIata,
    flyTo: watch.destinationIata,
    dateFrom: from,
    dateTo: to,
    tripDurationDays: watch.tripDurationDays,
    durationFlexDays: watch.durationFlexDays,
    currency: watch.currency,
  });

  // --- store, exactly as checkWatches does ---------------------------------
  const pricePence = Math.round(result.price * 100);
  const lastResult = {
    price: pricePence,
    currency: result.currency,
    departDate: result.departDate,
    returnDate: result.returnDate ?? null,
    tripType: result.tripType,
    airlines: result.airlines,
    details: result.details,
  };
  const alert = {
    price: pricePence,
    flightDate: result.departDate,
    rawResult: result.details,
  };
  const d = lastResult.details;

  // --- what the DASHBOARD CARD shows ---------------------------------------
  const out = d.slices[0];
  console.log("=== DASHBOARD CARD ===");
  console.log(`  ${watch.departureCity} -> ${watch.destinationCity}`);
  console.log(`  Cheapest seen: ${formatMoney(pricePence, watch.currency)}`);
  console.log(
    `  ${out.segments[0].airlineName}  ${formatTime(out.departingAt)} -> ${formatTime(out.arrivingAt)}\n`
  );

  // --- what the DETAIL PAGE shows ------------------------------------------
  console.log("=== DETAIL PAGE: full flight details ===");
  d.slices.forEach((s, i) => {
    const label = d.slices.length > 1 ? (i === 0 ? "Outbound" : "Return") : "Flight";
    const seg = s.segments[0];
    console.log(
      `  ${label}: ${formatDate(s.departingAt)}  ${s.origin} ${formatTime(s.departingAt)} -> ${s.destination} ${formatTime(s.arrivingAt)}`
    );
    console.log(
      `           ${seg.airlineName} ${seg.flightNumber} · ${formatDuration(s.durationISO)} · ${s.stops === 0 ? "Direct" : s.stops + " stop(s)"} · ${seg.aircraft}`
    );
  });
  console.log(
    `  Cabin: ${d.cabinClass} · Offer: ${d.offerId} · expires ${d.expiresAt}\n`
  );

  // --- what the EMAIL contains (deliberately minimal) ----------------------
  const email = buildAlertEmail({ watch, pricePence });
  console.log("=== EMAIL ===");
  console.log(`  Subject: ${email.subject}`);
  console.log(
    "  Text:\n" +
      email.text
        .split("\n")
        .map((l) => "    " + l)
        .join("\n") +
      "\n"
  );

  // --- ASSERTIONS ----------------------------------------------------------
  // Dashboard/detail must carry the full details.
  if (!d.offerId) fail("details.offerId missing");
  if (!out.segments[0].flightNumber) fail("flight number missing from details");
  if (!out.segments[0].airlineName) fail("airline name missing from details");
  if (!out.departingAt || !out.arrivingAt) fail("times missing from details");
  if (!d.cabinClass) fail("cabin class missing from details");
  if (lastResult.tripType === "return" && d.slices.length !== 2)
    fail("return trip should capture 2 slices");
  if (!alert.rawResult) fail("alert.rawResult (details) missing");

  // Email must be high-level: destination + price, but NONE of the specifics.
  const emailBlob = `${email.subject}\n${email.text}\n${email.html}`;
  assertIncludes(emailBlob, watch.destinationCity, "email");
  assertIncludes(emailBlob, formatMoney(pricePence, watch.currency), "email");
  for (const s of d.slices) {
    for (const seg of s.segments) {
      assertExcludes(emailBlob, seg.airlineName, "email (airline)");
      assertExcludes(emailBlob, seg.flightNumber, "email (flight number)");
      assertExcludes(emailBlob, seg.aircraft, "email (aircraft)");
      assertExcludes(emailBlob, formatTime(seg.departingAt), "email (time)");
    }
  }
  assertExcludes(emailBlob, d.offerId, "email (offer id)");

  if (process.exitCode) {
    console.log("Some assertions failed (see above).");
  } else {
    console.log(
      "✅ Full details on dashboard/detail; email stayed high-level (no airline/flight no./times)."
    );
  }
}

main().catch((err) => {
  console.error("\nTest crashed:", err.message);
  process.exit(1);
});
