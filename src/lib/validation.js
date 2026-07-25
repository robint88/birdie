import { poundsToPence } from "@/lib/format";

export const FLEX_MIN = 0;
export const FLEX_MAX = 5;
export const TRIP_DURATION_MIN = 1;
export const TRIP_DURATION_MAX = 90;
export const VALID_STATUSES = ["active", "paused", "alerted", "expired"];

const DAY_MS = 24 * 60 * 60 * 1000;

// Validate and normalize the payload for creating a watch. Returns
// { data } on success or { error } (a human-readable string) on failure.
// `maxPrice` comes in as pounds from the form and is stored as pence.
export function validateWatchInput(body) {
  const {
    departureCity,
    departureIata,
    destinationCity,
    destinationIata,
    departureDate,
    flexDays,
    tripDurationDays,
    durationFlexDays,
    maxPrice,
  } = body ?? {};

  if (!departureCity || !departureIata) {
    return { error: "Please choose a departure city." };
  }
  if (!destinationCity || !destinationIata) {
    return { error: "Please choose a destination city." };
  }
  if (departureIata.toUpperCase() === destinationIata.toUpperCase()) {
    return { error: "Departure and destination need to be different places." };
  }

  // Single target outbound date + its flex.
  const departure = new Date(departureDate);
  if (Number.isNaN(departure.getTime())) {
    return { error: "Please pick a valid departure date." };
  }
  const flex = clampFlex(flexDays);

  // `departure` comes from a date-only string ("2026-07-28"), which parses to
  // UTC midnight — so compare against UTC midnight today, consistent with how
  // searchWindow() does its date math. Reject only if the *whole* outbound
  // window (departureDate + flexDays) is already in the past.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const windowEnd = new Date(departure.getTime() + flex * DAY_MS);
  if (windowEnd < today) {
    return { error: "That departure window is entirely in the past." };
  }

  // tripDurationDays is optional: present => round trip (nights away),
  // absent/empty => one-way. durationFlexDays is the ± on the trip length.
  let duration = null;
  const durFlex = clampFlex(durationFlexDays);
  const hasDuration =
    tripDurationDays !== null &&
    tripDurationDays !== undefined &&
    String(tripDurationDays).trim() !== "";
  if (hasDuration) {
    duration = Number.parseInt(tripDurationDays, 10);
    if (Number.isNaN(duration) || duration < TRIP_DURATION_MIN) {
      return { error: "Please set a trip length of at least 1 day." };
    }
    if (duration > TRIP_DURATION_MAX) {
      return { error: `Trip length can be at most ${TRIP_DURATION_MAX} days.` };
    }
  }

  // Targets are whole pounds. Strip any currency symbol, grouping commas or
  // stray whitespace first, so "£2,000" / "2,000" parse instead of erroring.
  // Then round to a whole pound so the stored value always matches what
  // formatMoney() displays (which rounds to 0 dp) — no "£550.50 → £551" drift.
  const cleaned =
    typeof maxPrice === "string"
      ? maxPrice.replace(/[£,\s]/g, "")
      : maxPrice;
  const rawPounds = Number(cleaned);
  if (!Number.isFinite(rawPounds) || rawPounds <= 0) {
    return { error: "Please set a maximum price above £0." };
  }
  const pricePounds = Math.round(rawPounds);

  return {
    data: {
      departureCity: String(departureCity).trim(),
      departureIata: String(departureIata).trim().toUpperCase(),
      destinationCity: String(destinationCity).trim(),
      destinationIata: String(destinationIata).trim().toUpperCase(),
      departureDate: departure,
      flexDays: flex,
      tripDurationDays: duration,
      durationFlexDays: durFlex,
      maxPrice: poundsToPence(pricePounds),
      currency: "GBP",
    },
  };
}

function clampFlex(value) {
  let f = Number.parseInt(value, 10);
  if (Number.isNaN(f)) f = 3;
  return Math.min(FLEX_MAX, Math.max(FLEX_MIN, f));
}
