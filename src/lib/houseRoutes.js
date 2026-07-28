// Shared constants/helpers for "house routes" - seeded internal watches used to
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
// strided evenly across the 90-day window (see eachDate). Multiplied by
// HOUSE_BATCH_SIZE this sets the offer-request calls per run - see below.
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
// Duffel allows only ~10 offer requests per fixed 60s window. With Fluid Compute
// a cron run lasts ~270s (see RUN_BUDGET_MS in checkWatches.js), spanning ~4-5 of
// those windows - the duffel.js throttle bursts to the per-window ceiling, waits
// for the reset, then bursts again. So a run can afford ~4 windows × 10 = ~40
// calls; we target a conservative 36, leaving ~a window of headroom so runs
// finish cleanly instead of deferring the tail to 429 retries.
export const HOUSE_CALLS_PER_RUN = 36;

// One daily run covers HOUSE_CALLS_PER_RUN / HOUSE_SAMPLE_DATES routes: at 36
// calls / 3 dates = 12 routes/run, the 38 house routes cycle fully in
// ceil(38/12) = 4 days (was ~13 days at 3 routes/run). The slice rotates by DATE
// (floor(daysSinceEpoch) mod count) - no stored cursor to drift, no extra cron
// jobs on Hobby.
export const HOUSE_BATCH_SIZE = Math.floor(HOUSE_CALLS_PER_RUN / HOUSE_SAMPLE_DATES);

export function houseBatchCount(total) {
  return Math.max(1, Math.ceil(total / HOUSE_BATCH_SIZE));
}

// Which batch to run today: floor(daysSinceEpoch) mod count, so consecutive days
// cycle 0,1,2,0,1,2,… and every route is covered once per cycle.
export function houseBatchIndexForDay(count, now = new Date()) {
  const day = Math.floor(now.getTime() / DAY_MS);
  return ((day % count) + count) % count;
}
