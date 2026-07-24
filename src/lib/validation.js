import { poundsToPence } from "@/lib/format";

export const FLEX_MIN = 0;
export const FLEX_MAX = 5;
export const VALID_STATUSES = ["active", "paused", "alerted", "expired"];

// Validate and normalize the payload for creating a watch. Returns
// { data } on success or { error } (a human-readable string) on failure.
// `maxPrice` comes in as pounds from the form and is stored as pence.
export function validateWatchInput(body) {
  const {
    departureCity,
    departureIata,
    destinationCity,
    destinationIata,
    earliestDate,
    latestDate,
    flexDays,
    returnDate,
    returnFlexDays,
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

  const earliest = new Date(earliestDate);
  const latest = new Date(latestDate);
  if (Number.isNaN(earliest.getTime()) || Number.isNaN(latest.getTime())) {
    return { error: "Please pick a valid travel window." };
  }
  if (latest < earliest) {
    return { error: "The latest date can't be before the earliest date." };
  }

  // `earliest`/`latest` come from date-only strings ("2026-07-28"), which parse
  // to UTC midnight — so compare against UTC midnight today, not local midnight,
  // to stay consistent with how the search windows (searchWindow/returnWindow)
  // do their date math. Mixing local and UTC midnight here could reject or
  // accept a same-day window off by one at the boundary.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (latest < today) {
    return { error: "That travel window is entirely in the past." };
  }

  let flex = Number.parseInt(flexDays, 10);
  if (Number.isNaN(flex)) flex = 3;
  flex = Math.min(FLEX_MAX, Math.max(FLEX_MIN, flex));

  // returnDate is optional: present => round trip, absent/empty => one-way.
  let ret = null;
  let retFlex = clampFlex(returnFlexDays);
  if (returnDate) {
    ret = new Date(returnDate);
    if (Number.isNaN(ret.getTime())) {
      return { error: "Please pick a valid return date." };
    }
    // The return must depart on or after the earliest outbound departure.
    if (ret < earliest) {
      return { error: "The return date can't be before you fly out." };
    }
  }

  // Targets are whole pounds. We round to a whole pound before converting to
  // pence so the stored value always matches what formatMoney() displays
  // (which rounds to 0 decimal places) — no "£550.50 stored, £551 shown" drift.
  const rawPounds = Number(maxPrice);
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
      earliestDate: earliest,
      latestDate: latest,
      flexDays: flex,
      returnDate: ret,
      returnFlexDays: retFlex,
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
