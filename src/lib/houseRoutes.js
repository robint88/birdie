// Shared constants/helpers for "house routes" — seeded internal watches used to
// build price history / content, NOT real user searches. Kept dependency-free
// so both the app (via @/ alias) and one-off scripts (via relative import) can
// use it.
//
// House-route behaviour (see checkWatches.js / expiry.js / admin):
//  - checked daily like any watch, but ALWAYS log to PriceCheck and NEVER
//    alert/email (there's no user to notify),
//  - search a rolling "next N days" window relative to today (not a fixed date
//    that eventually passes),
//  - never marked expired,
//  - owned by a dedicated system User (not a real account) and excluded from
//    user-facing/admin "real demand" metrics.

// clerkId of the synthetic system user that owns all house routes.
export const HOUSE_SYSTEM_CLERK_ID = "system-house-routes";

// How far ahead house routes search, recalculated relative to today each run.
export const HOUSE_ROLLING_DAYS = 90;

// Dates sampled across that window per house route (one Duffel call each),
// strided evenly across the 90-day window (see eachDate). Kept at 4 so each
// route needs a single inner-concurrency round, and the whole (separate)
// house-route cron finishes comfortably under the 60s cap even across dozens of
// routes — fewer, reliable data points beats timing out. Bump cautiously
// (mind Duffel rate limits) if you want denser sampling.
export const HOUSE_SAMPLE_DATES = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

// Rolling outbound window for a house route: [today, today + HOUSE_ROLLING_DAYS],
// in UTC (consistent with the rest of the app's date handling).
export function houseSearchWindow(now = new Date()) {
  const from = new Date(now);
  from.setUTCHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + HOUSE_ROLLING_DAYS * DAY_MS);
  return { from, to };
}
