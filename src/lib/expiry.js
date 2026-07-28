// Watch expiry.
//
// A watch stops being useful once its last searchable date has passed - there's
// no future date left for a flight to match, so checking it daily just burns API
// calls. This module is the single source of truth for "has this watch's window
// passed?", shared by the cron sweep and the UI so they always agree.
//
// Dates follow the same UTC convention as the rest of the app: watch dates are
// stored at UTC midnight and all window math is done in UTC (see duffel.js), so
// we compare whole UTC calendar days here too.

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(value) {
  const d = new Date(value);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// The last calendar date this watch will ever search. The latest outbound date
// is departureDate + flexDays; for return watches, the latest possible return is
// that latest outbound plus tripDurationDays + durationFlexDays.
//   - one-way: departureDate + flexDays
//   - return:  departureDate + flexDays + tripDurationDays + durationFlexDays
export function lastSearchDate(watch) {
  const latestOutboundMs =
    new Date(watch.departureDate).getTime() + (watch.flexDays ?? 0) * DAY_MS;
  if (watch.tripDurationDays != null) {
    return new Date(
      latestOutboundMs +
        (watch.tripDurationDays + (watch.durationFlexDays ?? 0)) * DAY_MS
    );
  }
  return new Date(latestOutboundMs);
}

// True once that last searchable day is strictly in the past (before today,
// UTC). On the last day itself the watch is NOT expired - it can still match.
// House routes use a rolling window and never expire.
export function isWatchExpired(watch, now = new Date()) {
  if (watch.isHouseRoute) return false;
  return startOfUtcDay(lastSearchDate(watch)) < startOfUtcDay(now);
}

// The status to *display* for a watch. An active watch whose window has already
// passed reads as "expired" straight away, even before the next cron run flips
// the stored status in the DB. paused / alerted / expired are shown as-is.
export function effectiveStatus(watch, now = new Date()) {
  if (watch.status === "active" && isWatchExpired(watch, now)) {
    return "expired";
  }
  return watch.status;
}
