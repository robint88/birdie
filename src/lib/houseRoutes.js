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
// strided evenly across the 90-day window (see eachDate). Sized against Duffel's
// real limit — 10 offer requests per ~60s window — together with HOUSE_BATCH_SIZE
// so one cron run stays at/under 10 calls: 3 dates × 3 routes = 9 calls/run.
export const HOUSE_SAMPLE_DATES = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

// Rolling outbound window for a house route: [today, today + HOUSE_ROLLING_DAYS],
// in UTC (consistent with the rest of the app's date handling).
export function houseSearchWindow(now = new Date()) {
  const from = new Date(now);
  from.setUTCHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + HOUSE_ROLLING_DAYS * DAY_MS);
  return { from, to };
}

// ---- Batch rotation -------------------------------------------------------
// Duffel allows only ~10 offer requests per 60s window, and a Hobby cron runs
// once/day, so each daily run can only afford ~10 Duffel calls. At 3 sampled
// dates/route that's 3 routes/run (9 calls). The slice rotates by DATE (no stored
// cursor to drift, no extra cron jobs on Hobby), covering all routes over a full
// cycle of ceil(total / batch) days — ~13 days for the current 38 routes.
export const HOUSE_BATCH_SIZE = 3;

export function houseBatchCount(total) {
  return Math.max(1, Math.ceil(total / HOUSE_BATCH_SIZE));
}

// Which batch to run today: floor(daysSinceEpoch) mod count, so consecutive days
// cycle 0,1,2,0,1,2,… and every route is covered once per cycle.
export function houseBatchIndexForDay(count, now = new Date()) {
  const day = Math.floor(now.getTime() / DAY_MS);
  return ((day % count) + count) % count;
}
