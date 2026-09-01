// Duffel flight search client.
//
// Duffel replaces Kiwi.com Tequila (which is invitation-only for new devs).
// Duffel's Offer Requests API does NOT support a single-call date-range search -
// one request = one fixed departure date (and one fixed return date for round
// trips). So to honour a Birdie watch's flexible window we *loop*: enumerate the
// candidate outbound dates across departureDate ± flexDays, fire an Offer Request
// per date (per date pair for round trips), and keep the cheapest.
//
// For round trips the return date is COUPLED to each outbound date - computed as
// `outbound + tripDurationDays ± durationFlexDays` - never searched as an
// independent range. That keeps the trip length close to what the user asked for
// and cuts the number of API calls versus two independent windows.
//
// Public interface (consumed by checkWatches.js): searchCheapestFlight /
// searchWindow / isMockEnabled.
//
// Docs: https://duffel.com/docs/api/offer-requests/create-offer-request

const DUFFEL_BASE = "https://api.duffel.com";
const DAY_MS = 24 * 60 * 60 * 1000;

// Looping guardrails. Each Offer Request is a real (slow) supplier call, so we
// bound how many we make. eachDate() strides evenly across a window when it is
// larger than the cap, so we still sample the whole range rather than only its
// first few days. Tune these as scale/latency needs change.
const MAX_OUTBOUND_DATES = 15;
// Return dates are coupled to each outbound date (outbound + duration ±
// durationFlex), so this caps the small per-outbound return window, not an
// independent range. Big enough to cover ±5 days without striding.
const MAX_RETURN_DATES_PER_OUTBOUND = 11;
const MAX_DATE_PAIRS = 60;
const CONCURRENCY = 4;

function apiToken() {
  const token = process.env.DUFFEL_API_TOKEN;
  if (!token) {
    throw new Error(
      "DUFFEL_API_TOKEN is not set. Add it to your environment before searching flights."
    );
  }
  return token;
}

function duffelHeaders() {
  return {
    Authorization: `Bearer ${apiToken()}`,
    "Duffel-Version": process.env.DUFFEL_API_VERSION || "v2",
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

// Duffel expects departure_date as YYYY-MM-DD.
export function toDuffelDate(date) {
  const d = new Date(date);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ---- Mock mode ------------------------------------------------------------
// Set MOCK_FLIGHTS=1 to skip the live Duffel API entirely and return a
// deterministic, plausible fake offer - including full flight details (airline,
// flight number, times, aircraft, cabin) so the dashboard/detail UI can be
// exercised without a real Duffel connection. Handy for testing the full
// create -> cron -> alert -> email loop locally before Duffel access is live.

export function isMockEnabled() {
  const v = process.env.MOCK_FLIGHTS;
  return v === "1" || v === "true";
}

// Cheap stable string hash so the same route+dates always yield the same fare
// (no Math.random - keeps tests reproducible).
function hashCode(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

const MOCK_AIRLINES = [
  { iata_code: "BA", name: "British Airways" },
  { iata_code: "LH", name: "Lufthansa" },
  { iata_code: "AF", name: "Air France" },
  { iata_code: "KL", name: "KLM" },
  { iata_code: "EK", name: "Emirates" },
  { iata_code: "QR", name: "Qatar Airways" },
];
const MOCK_AIRCRAFT = ["Airbus A350", "Boeing 787-9", "Airbus A320neo", "Boeing 777-300ER"];

const pad2 = (n) => String(n).padStart(2, "0");

// Build one Duffel-shaped segment. Times are anchored in UTC (…Z) so they render
// identically under formatDate/formatTime (which format in UTC), same as the
// noon-UTC convention used elsewhere.
function mockSegment({ from, to, dayStr, depHour, depMin, durMins, airline, flightNumber, aircraft }) {
  const depMs = Date.parse(`${dayStr}T${pad2(depHour)}:${pad2(depMin)}:00.000Z`);
  const arrMs = depMs + durMins * 60000;
  const iso = (ms) => new Date(ms).toISOString();
  return {
    origin: { iata_code: from, name: `${from} Airport`, city_name: from },
    destination: { iata_code: to, name: `${to} Airport`, city_name: to },
    departing_at: iso(depMs),
    arriving_at: iso(arrMs),
    marketing_carrier: airline,
    marketing_carrier_flight_number: String(flightNumber),
    operating_carrier: airline,
    aircraft: { name: aircraft },
    passengers: [
      { cabin_class: "economy", cabin_class_marketing_name: "Economy" },
    ],
  };
}

function isoDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `PT${h}H${m}M`;
}

// Calculate ISO duration from departure and arrival times (ISO strings).
// Used as fallback when Duffel doesn't include duration on a slice.
function calculateDurationISO(departingAtISO, arrivingAtISO) {
  if (!departingAtISO || !arrivingAtISO) return null;
  const dep = new Date(departingAtISO);
  const arr = new Date(arrivingAtISO);
  if (Number.isNaN(dep.getTime()) || Number.isNaN(arr.getTime())) return null;
  const mins = Math.round((arr.getTime() - dep.getTime()) / 60000);
  if (mins <= 0) return null;
  return isoDuration(mins);
}

// Assemble a full fake Duffel offer, then normalise it through the SAME code
// path as a real offer so the stored/displayed shape is guaranteed identical.
function mockNormalizedOffer({ flyFrom, flyTo, dateFrom, tripDurationDays, currency, isRound }) {
  const departDay = toDuffelDate(dateFrom);
  const returnDay = isRound
    ? toDuffelDate(new Date(new Date(dateFrom).getTime() + tripDurationDays * DAY_MS))
    : null;

  const seed = hashCode(`${flyFrom}-${flyTo}-${departDay}`);
  const oneWay = 70 + (seed % 620);
  const price = isRound ? Math.round(oneWay * 1.85) : oneWay;

  const airline = MOCK_AIRLINES[seed % MOCK_AIRLINES.length];
  const aircraft = MOCK_AIRCRAFT[seed % MOCK_AIRCRAFT.length];
  const outDurMins = 120 + (seed % 660); // ~2h–13h
  const outSeg = mockSegment({
    from: flyFrom,
    to: flyTo,
    dayStr: departDay,
    depHour: 6 + (seed % 12),
    depMin: (seed * 7) % 60,
    durMins: outDurMins,
    airline,
    flightNumber: 100 + (seed % 8800),
    aircraft,
  });

  const slices = [
    {
      origin: { iata_code: flyFrom, name: `${flyFrom} Airport`, city_name: flyFrom },
      destination: { iata_code: flyTo, name: `${flyTo} Airport`, city_name: flyTo },
      duration: isoDuration(outDurMins),
      segments: [outSeg],
    },
  ];

  if (isRound) {
    const retDurMins = 120 + ((seed >> 3) % 660);
    const retSeg = mockSegment({
      from: flyTo,
      to: flyFrom,
      dayStr: returnDay,
      depHour: 9 + (seed % 10),
      depMin: (seed * 3) % 60,
      durMins: retDurMins,
      airline,
      flightNumber: 200 + (seed % 8700),
      aircraft,
    });
    slices.push({
      origin: { iata_code: flyTo, name: `${flyTo} Airport`, city_name: flyTo },
      destination: { iata_code: flyFrom, name: `${flyFrom} Airport`, city_name: flyFrom },
      duration: isoDuration(retDurMins),
      segments: [retSeg],
    });
  }

  const offer = {
    id: `off_mock_${seed}`,
    // Real Duffel offers expire quickly; a short window exercises the display.
    expires_at: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
    owner: airline,
    total_amount: String(price),
    total_currency: currency,
    slices,
  };

  return normalizeOffer(offer, { currency, isRound, requestedCurrency: currency });
}

// ---- Date windows ---------------------------------------------------------
//
// All window math here is done in UTC on purpose. Watch dates are stored at UTC
// midnight (the form's date-only strings parse that way), and the day strings we
// send to Duffel come from toDuffelDate() using UTC components. Keeping the
// arithmetic, the "not in past" clamp, and the per-day stepping all in UTC means
// a search never lands on the wrong calendar day due to a local/UTC mismatch.

function notInPast(date) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return date < today ? today : date;
}

// The outbound search window: a single departureDate ± flexDays. Never searches
// into the past (Duffel rejects past departure dates).
export function searchWindow({ departureDate, flexDays = 0 }) {
  const mid = new Date(departureDate).getTime();
  const from = new Date(mid - flexDays * DAY_MS);
  const to = new Date(mid + flexDays * DAY_MS);
  return { from: notInPast(from), to };
}

// Inclusive list of YYYY-MM-DD dates from `from` to `to`. If the span has more
// than `maxCount` days, stride evenly so we cover the whole window (rather than
// truncating to the first N days) while staying under the call budget.
function eachDate(from, to, maxCount) {
  const start = new Date(from);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setUTCHours(0, 0, 0, 0);
  if (end < start) return [];

  const totalDays = Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
  const stride = Math.max(1, Math.ceil(totalDays / maxCount));

  const dates = [];
  for (let t = start.getTime(); t <= end.getTime(); t += stride * DAY_MS) {
    dates.push(toDuffelDate(new Date(t)));
  }
  return dates;
}

// Run `fn` over `items` with a fixed concurrency ceiling. Each settled result
// is { ok, value } or { ok:false, error } so one failing call can't reject all.
async function mapWithConcurrency(items, limit, fn) {
  const results = [];
  for (let i = 0; i < items.length; i += limit) {
    const batch = items.slice(i, i + limit);
    const settled = await Promise.all(
      batch.map((item) =>
        fn(item).then(
          (value) => ({ ok: true, value }),
          (error) => ({ ok: false, error })
        )
      )
    );
    results.push(...settled);
  }
  return results;
}

// ---- Offer search ---------------------------------------------------------

const MAX_RETRIES = 3;

function abortError() {
  const e = new Error("Aborted (run budget reached)");
  e.name = "AbortError";
  return e;
}

// Sleep that rejects promptly if the (optional) AbortSignal fires - so a request
// waiting on the throttle or a backoff can be cut off when the run budget is hit.
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(abortError());
      },
      { once: true }
    );
  });

// Milliseconds until Duffel's rate-limit window resets. Honours Retry-After, and
// parses RateLimit-Reset whether it's delta-seconds ("42") OR an HTTP date
// ("Sun, 26 Jul 2026 17:21:00 GMT" - which is what Duffel actually sends).
function resetDelayMs(res) {
  const retryAfter = Number(res.headers.get("retry-after"));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return retryAfter * 1000;

  const reset = res.headers.get("ratelimit-reset");
  if (reset) {
    const asSeconds = Number(reset);
    if (Number.isFinite(asSeconds) && asSeconds > 0) return asSeconds * 1000;
    const ts = Date.parse(reset); // HTTP-date form
    if (Number.isFinite(ts)) return ts - Date.now();
  }
  return 0;
}

// ---- Global dispatch throttle ---------------------------------------------
// Duffel rate-limits the Offer Requests endpoint; firing ~20 at once returns
// 429. Rather than react with retries alone, we cap the DISPATCH RATE so calls
// leave at a rate the limit allows. Duffel doesn't document one fixed number -
// it returns RateLimit-* headers per response - so we combine a conservative
// fixed baseline (DUFFEL_MAX_RPS, default 5, read live so it's tunable in Vercel
// without a redeploy) with adaptive backoff when a response says the window is
// exhausted (remaining <= 0 → pause dispatch until reset).
//
// The live Offer Requests limit is ~10 per fixed 60s window: dispatch bursts to
// the window ceiling, then the remaining<=0 backoff pauses until reset. Over a
// ~270s run (Fluid Compute, see RUN_BUDGET_MS) that's ~4-5 windows - ~40-50 calls
// per run. DUFFEL_MAX_RPS only spaces the intra-burst dispatch.
let throttleNextSlot = 0;

function maxRps() {
  const v = Number(process.env.DUFFEL_MAX_RPS);
  return Number.isFinite(v) && v > 0 ? v : 5;
}

// Reserve the next dispatch slot (spacing calls to ~maxRps/second) and wait for
// it. Abortable so a run that hits its time budget stops waiting.
async function throttleAcquire(signal) {
  const intervalMs = 1000 / maxRps();
  const now = Date.now();
  const start = Math.max(now, throttleNextSlot);
  throttleNextSlot = start + intervalMs;
  const wait = start - now;
  if (wait > 0) await sleep(wait, signal);
}

// If a response says the rate-limit window is exhausted, push the next slot out
// to the reset so every in-flight caller backs off together (clamped so a bad
// header can't stall dispatch for minutes).
function throttleObserve(res) {
  const remaining = Number(res.headers.get("ratelimit-remaining"));
  if (Number.isFinite(remaining) && remaining <= 0) {
    const delay = Math.min(Math.max(resetDelayMs(res), 0), 120000);
    if (delay > 0) {
      throttleNextSlot = Math.max(throttleNextSlot, Date.now() + delay);
    }
  }
}

// ---- Dispatch logging -----------------------------------------------------
// Verbose per-request logging to the server console (Vercel function logs) so we
// can SEE when each request was actually released by the throttle and what
// Duffel's rate-limit headers say. On by default; set DUFFEL_DEBUG=0 to silence.
let dispatchSeq = 0;
let lastDispatchAt = 0;
const duffelDebug = () => process.env.DUFFEL_DEBUG !== "0";

function rateHeaders(res) {
  return {
    limit: res.headers.get("ratelimit-limit"),
    remaining: res.headers.get("ratelimit-remaining"),
    reset: res.headers.get("ratelimit-reset"),
    retryAfter: res.headers.get("retry-after"),
  };
}

// One Duffel Offer Request for a single, fully-fixed itinerary. Returns the
// cheapest offer object from that request, or null if it returned no offers.
//
// Retries on 429 (rate limit) and transient 5xx with exponential backoff +
// jitter, honouring any Retry-After header - firing many offer requests at once
// (e.g. the house-route sweep) can otherwise trip Duffel's rate limit.
//
// CITY vs AIRPORT codes: `flyFrom`/`flyTo` may be either an airport IATA code
// (e.g. "LHR") or a city / metropolitan-area code (e.g. "LON", "NYC", "TYO").
// Duffel's Offer Request accepts BOTH and, for a city code, automatically
// searches across every airport in that metro area. So we do NOT loop per
// airport ourselves - we pass whatever code the user picked straight through.
// (Per Duffel docs: origin/destination accept an airport's or a city's IATA
// code - https://duffel.com/docs/api/offer-requests/create-offer-request .)
async function requestCheapestOffer(params, attempt = 0) {
  const { flyFrom, flyTo, departDate, returnDate, signal } = params;
  const slices = [
    { origin: flyFrom, destination: flyTo, departure_date: departDate },
  ];
  if (returnDate) {
    slices.push({
      origin: flyTo,
      destination: flyFrom,
      departure_date: returnDate,
    });
  }

  // Wait for a dispatch slot so we don't exceed the allowed request rate.
  await throttleAcquire(signal);

  // Log exactly when this request was released (and the gap since the previous
  // dispatch) - this shows whether every request really is being throttled.
  const seq = ++dispatchSeq;
  if (duffelDebug()) {
    const t = Date.now();
    const gap = lastDispatchAt ? t - lastDispatchAt : 0;
    lastDispatchAt = t;
    console.log(
      `[duffel] #${seq} dispatch +${gap}ms ${flyFrom}->${flyTo} ${departDate}${attempt ? ` (retry ${attempt})` : ""}`
    );
  }

  const res = await fetch(
    `${DUFFEL_BASE}/air/offer_requests?return_offers=true&supplier_timeout=15000`,
    {
      method: "POST",
      headers: duffelHeaders(),
      signal,
      body: JSON.stringify({
        data: {
          slices,
          passengers: [{ type: "adult" }],
          cabin_class: "economy",
        },
      }),
    }
  );

  const rl = rateHeaders(res);
  if (duffelDebug()) {
    console.log(
      `[duffel] #${seq} <- ${res.status} rl(limit=${rl.limit} remaining=${rl.remaining} reset=${rl.reset} retryAfter=${rl.retryAfter})`
    );
  }

  // Adapt to Duffel's rate-limit headers (pause dispatch if the window is spent).
  throttleObserve(res);

  // Back off and retry on rate limiting / transient server errors. Wait for the
  // real window reset when Duffel signals one (capped), else exponential.
  if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
    const hintMs = resetDelayMs(res);
    const baseMs = hintMs > 0 ? hintMs : 500 * 2 ** attempt; // else 0.5s,1s,2s
    const jitter = Math.floor(baseMs * 0.3 * Math.random());
    await sleep(Math.min(baseMs + jitter, 15000), signal);
    return requestCheapestOffer(params, attempt + 1);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Duffel offer request failed (${res.status} ${res.statusText})${attempt ? ` after ${attempt} retries` : ""} rl(limit=${rl.limit} remaining=${rl.remaining} reset=${rl.reset}) for ${flyFrom}->${flyTo} ${departDate}: ${body.slice(0, 200)}`
    );
  }

  const json = await res.json();
  const offers = json?.data?.offers ?? [];
  if (offers.length === 0) return null;

  return offers.reduce((cheapest, offer) =>
    Number(offer.total_amount) < Number(cheapest.total_amount) ? offer : cheapest
  );
}

// Extract the full, structured flight details from a Duffel offer - the shape a
// future booking flow needs, so we never throw away data we'd have to re-fetch.
// Stored verbatim on the watch's lastResult and on the Alert record.
//
// Note on times: Duffel's `departing_at`/`arriving_at` are origin-LOCAL naive
// ISO strings ("2026-07-28T09:15:00", no zone). We keep them as-is; the UI
// formats them in UTC (formatDate/formatTime), which preserves the intended
// wall-clock day/time. Don't convert them to another zone.
export function buildFlightDetails(offer, isRound) {
  const wanted = offer.slices?.slice(0, isRound ? 2 : 1) ?? [];

  const slices = wanted.map((slice) => {
    const segs = slice.segments ?? [];
    const first = segs[0];
    const last = segs[segs.length - 1];
    const departingAt = first?.departing_at ?? null;
    const arrivingAt = last?.arriving_at ?? null;
    return {
      origin: slice.origin?.iata_code ?? first?.origin?.iata_code ?? null,
      destination:
        slice.destination?.iata_code ?? last?.destination?.iata_code ?? null,
      originName: slice.origin?.city_name || slice.origin?.name || null,
      destinationName:
        slice.destination?.city_name || slice.destination?.name || null,
      durationISO: slice.duration ?? calculateDurationISO(departingAt, arrivingAt),
      departingAt,
      arrivingAt,
      stops: Math.max(0, segs.length - 1),
      segments: segs.map((seg) => {
        const code =
          seg.marketing_carrier?.iata_code ||
          seg.operating_carrier?.iata_code ||
          null;
        const num = seg.marketing_carrier_flight_number ?? null;
        return {
          origin: seg.origin?.iata_code ?? null,
          destination: seg.destination?.iata_code ?? null,
          departingAt: seg.departing_at ?? null,
          arrivingAt: seg.arriving_at ?? null,
          airlineCode: code,
          airlineName:
            seg.marketing_carrier?.name || seg.operating_carrier?.name || null,
          flightNumber: code && num ? `${code}${num}` : num,
          operatingCode: seg.operating_carrier?.iata_code ?? null,
          aircraft: seg.aircraft?.name ?? null,
        };
      }),
    };
  });

  const firstPax = offer.slices?.[0]?.segments?.[0]?.passengers?.[0];

  return {
    offerId: offer.id ?? null,
    expiresAt: offer.expires_at ?? null,
    owner: {
      iataCode: offer.owner?.iata_code ?? null,
      name: offer.owner?.name ?? null,
    },
    cabinClass: firstPax?.cabin_class_marketing_name || firstPax?.cabin_class || null,
    slices,
  };
}

// Normalise a raw Duffel offer into the result shape the rest of the app
// consumes. Top-level fields are the quick summary (price/date/route); `details`
// carries the full structured offer.
function normalizeOffer(offer, { currency, isRound, requestedCurrency }) {
  const details = buildFlightDetails(offer, isRound);
  const outbound = details.slices[0] ?? null;
  const back = isRound ? (details.slices[1] ?? null) : null;

  const carriers = new Set();
  for (const slice of details.slices) {
    for (const seg of slice.segments) {
      if (seg.airlineCode) carriers.add(seg.airlineCode);
    }
  }
  if (details.owner.iataCode) carriers.add(details.owner.iataCode);

  // DEBUG: Log raw total_amount before any processing
  if (outbound && (outbound.origin === 'BHX' || outbound.origin === 'LON')) {
    console.log(`[DUFFEL-RAW] ${outbound.origin}→${outbound.destination} | RAW total_amount: "${offer.total_amount}" (typeof: ${typeof offer.total_amount}) | After Number(): ${Number(offer.total_amount)}`);
  }

  return {
    price: Number(offer.total_amount),
    currency: offer.total_currency || requestedCurrency || currency,
    departDate: outbound?.departingAt ?? null,
    returnDate: back?.departingAt ?? null,
    flyFrom: outbound?.origin ?? null,
    flyTo: outbound?.destination ?? null,
    cityFrom: outbound?.originName ?? outbound?.origin ?? null,
    cityTo: outbound?.destinationName ?? outbound?.destination ?? null,
    airlines: [...carriers],
    tripType: isRound ? "return" : "oneway",
    // Full structured details - stored and displayed; a booking flow's shape.
    details,
    raw: {
      id: offer.id,
      total_amount: offer.total_amount,
      total_currency: offer.total_currency,
    },
  };
}

/**
 * Search the cheapest fare for a city pair across an outbound date window, by
 * looping Duffel Offer Requests over each candidate date and keeping the
 * cheapest. For round trips, pass tripDurationDays (+ optional durationFlexDays):
 * each candidate outbound date gets its OWN return window, calculated as
 * `outbound + tripDurationDays ± durationFlexDays`. The return is never searched
 * as an independent range, so trip length always stays close to what was asked.
 * Omit tripDurationDays for one-way.
 *
 * @param {object} params
 * @param {string} params.flyFrom      Origin city/airport IATA (e.g. "MAN")
 * @param {string} params.flyTo        Destination IATA (e.g. "TYO")
 * @param {Date|string} params.dateFrom  Start of the outbound departure window
 * @param {Date|string} params.dateTo    End of the outbound departure window
 * @param {number} [params.tripDurationDays]  Nights away (round trip if set)
 * @param {number} [params.durationFlexDays]  ± days on the trip length
 * @param {number} [params.maxOutboundDates]  Cap on outbound dates sampled across
 *   the window (fewer = fewer API calls). Defaults to MAX_OUTBOUND_DATES.
 * @param {string} [params.currency]   ISO currency, defaults to GBP
 * @param {AbortSignal} [params.signal]
 * @returns {Promise<null | {
 *   price: number, currency: string, departDate: string, returnDate: string|null,
 *   flyFrom: string, flyTo: string, cityFrom: string, cityTo: string,
 *   airlines: string[], tripType: "oneway"|"return",
 *   details: object,  // full structured flight details (see buildFlightDetails)
 *   raw: object
 * }>} cheapest normalized offer across the window, or null if none was found.
 */
export async function searchCheapestFlight({
  flyFrom,
  flyTo,
  dateFrom,
  dateTo,
  tripDurationDays,
  durationFlexDays = 0,
  maxOutboundDates = MAX_OUTBOUND_DATES,
  currency = "GBP",
  signal,
}) {
  const isRound = tripDurationDays != null && tripDurationDays > 0;

  // Offline/testing shortcut - see mockNormalizedOffer(). For round trips the
  // fake return is coupled to the outbound + duration, same as the real search.
  if (isMockEnabled()) {
    return mockNormalizedOffer({
      flyFrom,
      flyTo,
      dateFrom,
      tripDurationDays,
      currency,
      isRound,
    });
  }

  // Candidate outbound dates across the window (capped/strided).
  const outboundDates = eachDate(dateFrom, dateTo, maxOutboundDates);

  // Build coupled (outbound, return) pairs. Each outbound date gets its own
  // return window relative to it, so the trip length is always ~tripDurationDays
  // - never two loosely-related date ranges.
  let pairs = [];
  if (isRound) {
    for (const out of outboundDates) {
      const outMs = new Date(out).getTime();
      // Return window for THIS outbound; clamp its start to at least the day
      // after departure in case durationFlexDays >= tripDurationDays.
      const rFrom = new Date(
        Math.max(
          outMs + DAY_MS,
          outMs + (tripDurationDays - durationFlexDays) * DAY_MS
        )
      );
      const rTo = new Date(outMs + (tripDurationDays + durationFlexDays) * DAY_MS);
      for (const back of eachDate(rFrom, rTo, MAX_RETURN_DATES_PER_OUTBOUND)) {
        pairs.push({ departDate: out, returnDate: back });
      }
    }
  } else {
    pairs = outboundDates.map((out) => ({ departDate: out, returnDate: null }));
  }

  if (pairs.length === 0) return null;

  // Final safety net on total calls; stride-sample if we're over budget.
  if (pairs.length > MAX_DATE_PAIRS) {
    const stride = Math.ceil(pairs.length / MAX_DATE_PAIRS);
    const sampled = pairs.filter((_, i) => i % stride === 0);
    console.warn(
      `duffel: ${pairs.length} date pairs for ${flyFrom}->${flyTo} exceeds cap ${MAX_DATE_PAIRS}; sampling ${sampled.length} evenly across the window.`
    );
    pairs = sampled;
  }

  const settled = await mapWithConcurrency(pairs, CONCURRENCY, (pair) =>
    requestCheapestOffer({
      flyFrom,
      flyTo,
      departDate: pair.departDate,
      returnDate: pair.returnDate,
      currency,
      signal,
    })
  );

  const offers = settled
    .filter((r) => r.ok && r.value)
    .map((r) => r.value);

  if (offers.length === 0) {
    // If every single request errored, surface the first error rather than
    // silently reporting "no flights".
    const firstError = settled.find((r) => !r.ok);
    if (firstError && settled.every((r) => !r.ok)) {
      throw firstError.error;
    }
    return null;
  }

  const cheapest = offers.reduce((a, b) =>
    Number(b.total_amount) < Number(a.total_amount) ? b : a
  );

  return normalizeOffer(cheapest, {
    currency,
    isRound,
    requestedCurrency: currency,
  });
}

// Normalise a Duffel place (from Places Suggestions) into the small shape the
// autocomplete UI needs. `type` is "airport" or "city" (a metropolitan area
// covering several airports, e.g. LON, NYC, TYO).
function normalizePlace(p) {
  return {
    id: p.id || p.iata_code,
    type: p.type === "city" ? "city" : "airport",
    iata: p.iata_code,
    name: p.name,
    cityName: p.city_name ?? p.city?.name ?? null,
    countryCode: p.iata_country_code ?? null,
  };
}

/**
 * Live place autocomplete via Duffel's Place Suggestions endpoint. Returns both
 * airports and cities (metro areas) matching the query, each normalised for the
 * UI. Only entries with an IATA code are returned (we store/search by code).
 *
 *   GET https://api.duffel.com/places/suggestions?query=...
 *
 * Note: this hits the real Duffel API. Mock mode is handled one level up in the
 * /api/places route (it serves a small local list instead), so this stays a
 * thin real-API wrapper.
 *
 * @param {string} query
 * @param {object} [opts]
 * @param {AbortSignal} [opts.signal]
 * @returns {Promise<Array<{id,type,iata,name,cityName,countryCode}>>}
 */
export async function suggestPlaces(query, { signal } = {}) {
  const params = new URLSearchParams({ query });
  const res = await fetch(
    `${DUFFEL_BASE}/places/suggestions?${params.toString()}`,
    { headers: duffelHeaders(), signal }
  );

  if (!res.ok) {
    throw new Error(`Duffel place suggestions failed (${res.status})`);
  }

  const json = await res.json();
  return (json?.data ?? []).map(normalizePlace).filter((p) => p.iata);
}
