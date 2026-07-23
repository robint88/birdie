// Kiwi.com Tequila API client.
//
// Why Tequila: its /v2/search endpoint takes a *date range* (date_from ..
// date_to) and returns the cheapest fares across that whole range in a single
// call. A Birdie watch is exactly that shape — "sometime in October, ±3 days" —
// so we never brute-force one request per date pair.
//
// This module is deliberately standalone and side-effect free (no DB, no email)
// so it can be unit-tested on its own. See scripts/test-tequila.js for the
// Manchester -> Tokyo smoke test.
//
// Docs: https://tequila.kiwi.com/portal/docs/tequila_api/search_api
// Param names occasionally shift — check the portal if a call starts 400ing.

const TEQUILA_BASE = "https://api.tequila.kiwi.com";

function apiKey() {
  const key = process.env.TEQUILA_API_KEY;
  if (!key) {
    throw new Error(
      "TEQUILA_API_KEY is not set. Add it to your environment before searching flights."
    );
  }
  return key;
}

// ---- Mock mode ------------------------------------------------------------
// Set MOCK_FLIGHTS=1 to skip the live Tequila API entirely and return a
// deterministic, plausible fake fare. Handy for testing the full create ->
// cron -> alert -> email loop locally before Tequila access is approved.

export function isMockEnabled() {
  const v = process.env.MOCK_FLIGHTS;
  return v === "1" || v === "true";
}

// Cheap stable string hash so the same route+dates always yield the same price
// (no Math.random — keeps tests reproducible).
function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function mockOffer({ flyFrom, flyTo, dateFrom, returnFrom, currency, isRound }) {
  const seed = hashCode(`${flyFrom}-${flyTo}-${toTequilaDate(dateFrom)}`);
  // One-way fares between ~£70 and ~£690; round trips a bit under 2x.
  const oneWay = 70 + (seed % 620);
  const price = isRound ? Math.round(oneWay * 1.85) : oneWay;
  const departISO = new Date(dateFrom).toISOString();
  const returnISO = isRound ? new Date(returnFrom).toISOString() : null;

  return {
    price,
    currency,
    departDate: departISO,
    returnDate: returnISO,
    flyFrom,
    flyTo,
    cityFrom: flyFrom,
    cityTo: flyTo,
    airlines: ["ZZ"],
    deepLink: `https://example.com/mock-booking?from=${flyFrom}&to=${flyTo}`,
    tripType: isRound ? "return" : "oneway",
    raw: { mock: true, price, departDate: departISO, returnDate: returnISO },
  };
}

// Tequila expects dates as dd/mm/yyyy.
export function toTequilaDate(date) {
  const d = new Date(date);
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function notInPast(date) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return date < today ? today : date;
}

// Apply a watch's flexDays to its earliest/latest window, and never search into
// the past (Tequila rejects date_from earlier than today).
export function searchWindow({ earliestDate, latestDate, flexDays = 0 }) {
  const from = new Date(new Date(earliestDate).getTime() - flexDays * DAY_MS);
  const to = new Date(new Date(latestDate).getTime() + flexDays * DAY_MS);
  return { from: notInPast(from), to };
}

// For round trips: the return window is a single returnDate ± returnFlexDays.
// Returns null when the watch is one-way (no returnDate).
export function returnWindow({ returnDate, returnFlexDays = 0 }) {
  if (!returnDate) return null;
  const mid = new Date(returnDate).getTime();
  const from = new Date(mid - returnFlexDays * DAY_MS);
  const to = new Date(mid + returnFlexDays * DAY_MS);
  return { from: notInPast(from), to };
}

/**
 * Search the cheapest fare for a city pair across a departure date range.
 * Pass returnFrom/returnTo to search a round trip (return departure window);
 * omit them for one-way.
 *
 * @param {object} params
 * @param {string} params.flyFrom      Origin city/airport IATA (e.g. "MAN")
 * @param {string} params.flyTo        Destination IATA (e.g. "TYO")
 * @param {Date|string} params.dateFrom  Start of the outbound departure window
 * @param {Date|string} params.dateTo    End of the outbound departure window
 * @param {Date|string} [params.returnFrom]  Start of the return departure window (round trip)
 * @param {Date|string} [params.returnTo]    End of the return departure window (round trip)
 * @param {string} [params.currency]   ISO currency, defaults to GBP
 * @param {number} [params.limit]      How many results to fetch (we pick the cheapest)
 * @param {AbortSignal} [params.signal]
 * @returns {Promise<null | {
 *   price: number, currency: string, departDate: string, returnDate: string|null,
 *   flyFrom: string, flyTo: string, cityFrom: string, cityTo: string,
 *   airlines: string[], deepLink: string, tripType: "oneway"|"return", raw: object
 * }>} cheapest normalized offer, or null if the range has no flights.
 */
export async function searchCheapestFlight({
  flyFrom,
  flyTo,
  dateFrom,
  dateTo,
  returnFrom,
  returnTo,
  currency = "GBP",
  limit = 5,
  signal,
}) {
  const isRound = Boolean(returnFrom && returnTo);

  // Offline/testing shortcut — see mockOffer(). Lets you exercise the full
  // create -> cron -> alert loop without live Tequila access.
  if (isMockEnabled()) {
    return mockOffer({ flyFrom, flyTo, dateFrom, returnFrom, currency, isRound });
  }

  const params = new URLSearchParams({
    fly_from: flyFrom,
    fly_to: flyTo,
    date_from: toTequilaDate(dateFrom),
    date_to: toTequilaDate(dateTo),
    flight_type: isRound ? "round" : "oneway",
    adults: "1",
    curr: currency,
    sort: "price",
    // one_for_city collapses to the single cheapest option per destination city
    one_for_city: "1",
    limit: String(limit),
    partner_market: "uk",
    locale: "en",
    vehicle_type: "aircraft",
  });

  if (isRound) {
    params.set("return_from", toTequilaDate(returnFrom));
    params.set("return_to", toTequilaDate(returnTo));
  }

  const res = await fetch(`${TEQUILA_BASE}/v2/search?${params.toString()}`, {
    headers: { apikey: apiKey(), accept: "application/json" },
    signal,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Tequila search failed (${res.status} ${res.statusText}) for ${flyFrom}->${flyTo}: ${body.slice(0, 300)}`
    );
  }

  const json = await res.json();
  const offers = Array.isArray(json.data) ? json.data : [];
  if (offers.length === 0) return null;

  // sort=price already orders ascending, but be defensive.
  const cheapest = offers.reduce((a, b) => (b.price < a.price ? b : a));

  return {
    price: cheapest.price,
    currency: json.currency || currency,
    departDate: cheapest.local_departure || cheapest.dTime || null,
    returnDate: isRound ? returnDepartureFromRaw(cheapest) : null,
    flyFrom: cheapest.flyFrom,
    flyTo: cheapest.flyTo,
    cityFrom: cheapest.cityFrom,
    cityTo: cheapest.cityTo,
    airlines: cheapest.airlines || [],
    deepLink: cheapest.deep_link,
    tripType: isRound ? "return" : "oneway",
    raw: cheapest,
  };
}

// A round-trip offer's `route` array holds both directions; the return leg is
// the first segment whose `return` flag is 1. Best-effort — returns null if the
// shape isn't as expected.
function returnDepartureFromRaw(offer) {
  const legs = Array.isArray(offer.route) ? offer.route : [];
  const back = legs.find((leg) => leg.return === 1);
  return back?.local_departure || null;
}

/**
 * Resolve a free-text place name to a Tequila location code, using the
 * /locations query endpoint. Handy if you later replace the static airports
 * list with live lookup. Returns the top match or null.
 */
export async function resolveCity(query, { signal } = {}) {
  const params = new URLSearchParams({
    term: query,
    location_types: "city",
    limit: "1",
    active_only: "true",
  });

  const res = await fetch(`${TEQUILA_BASE}/locations/query?${params.toString()}`, {
    headers: { apikey: apiKey(), accept: "application/json" },
    signal,
  });

  if (!res.ok) {
    throw new Error(`Tequila locations lookup failed (${res.status})`);
  }

  const json = await res.json();
  const top = json.locations?.[0];
  if (!top) return null;
  return { name: top.name, code: top.code, country: top.country?.name };
}
