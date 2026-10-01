import { prisma } from "@/lib/prisma";
import { searchCheapestFlight, searchWindow } from "@/lib/duffel";
import { sendAlertEmail, sendNoFlightsEmail } from "@/lib/email";
import { isWatchExpired } from "@/lib/expiry";
import {
  houseSearchWindow,
  HOUSE_SAMPLE_DATES,
  houseBatchCount,
  houseBatchIndexForDay,
} from "@/lib/houseRoutes";

// City-to-airport mappings for route average normalization.
// Any specific airport code is normalized to its parent city code so that
// searches via city code and specific airport code contribute to the same
// route average, preventing data fragmentation.
const AIRPORT_TO_CITY = {
  // Europe
  LHR: "LON", // London Heathrow
  LGW: "LON", // Gatwick
  STN: "LON", // Stansted
  LTN: "LON", // Luton
  LCY: "LON", // City
  CDG: "PAR", // Paris Charles de Gaulle
  ORY: "PAR", // Orly
  BVA: "PAR", // Beauvais
  FCO: "ROM", // Rome Fiumicino
  CIA: "ROM", // Ciampino
  MXP: "MIL", // Milan Malpensa
  LIN: "MIL", // Linate
  HHN: "FRA", // Frankfurt Hahn
  TXL: "BER", // Berlin Tegel
  BER: "BER", // Berlin Brandenburg
  EIN: "AMS", // Eindhoven
  SWO: "IST", // Sabiha Gokcen (Istanbul)
  PRG: "PRG", // Prague

  // Asia
  ICN: "SEL", // Seoul Incheon
  GMP: "SEL", // Seoul Gimpo
  NRT: "TYO", // Tokyo Narita
  HND: "TYO", // Tokyo Haneda
  DMK: "BKK", // Bangkok Don Mueang
  PVG: "SHA", // Shanghai Pudong
  SHA: "SHA", // Shanghai Hongqiao

  // Americas
  JFK: "NYC", // New York JFK
  LGA: "NYC", // LaGuardia
  EWR: "NYC", // Newark
  ORD: "CHI", // Chicago O'Hare
  MDW: "CHI", // Chicago Midway
  DFW: "DAL", // Dallas Fort Worth
  DAL: "DAL", // Dallas Love Field
  IAH: "HOU", // Houston Bush
  HOU: "HOU", // Houston Hobby
  YYZ: "TOR", // Toronto Pearson
  YTZ: "TOR", // Toronto Island
  YVR: "VAC", // Vancouver
  GIG: "RIO", // Rio de Janeiro Galeão
  SDU: "RIO", // Rio de Janeiro Santos Dumont
  GRU: "SAO", // São Paulo Guarulhos
  CGH: "SAO", // São Paulo Congonhas
  EZE: "BUE", // Buenos Aires Ezeiza
  AEP: "BUE", // Buenos Aires Aeroparque
};

function normalizeDestination(iata) {
  return AIRPORT_TO_CITY[iata] || iata;
}

// How many watches to check at once. Tiny at v1 scale; bump this (or swap for a
// proper queue) as the number of active watches grows.
const CONCURRENCY = 5;

// Minimum interval between checks for a single watch. Targets roughly 2 checks/day
// per watch (at ~12h intervals). Render triggers hourly but this filter paces
// eligibility so we don't overwhelm Duffel or waste budget on redundant checks.
const MIN_CHECK_INTERVAL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Wall-clock budget for a cron run, safely under Vercel's function cap (300s on
// Hobby now that Fluid Compute is enabled; see maxDuration in the cron routes).
// A run this long spans several of Duffel's fixed 60s rate-limit windows: the
// dispatch throttle in duffel.js bursts up to the per-window ceiling (~10 offer
// requests), pauses until the window resets, then bursts again - so one run gets
// through ~4-5x more calls than the old 50s budget allowed. When the rate limit
// still means we can't check every watch in time, we process the
// least-recently-checked first and defer the rest to the next run (rather than
// timing out and silently starving everyone). The ~30s gap below the 300s cap
// leaves room to abort in-flight requests and persist results before Vercel
// hard-kills the function.
const RUN_BUDGET_MS = 270000;

// Neon's pooler can drop the first connection after an idle period (cold
// start): Prisma surfaces it as "Can't reach database server" (P1001) and the
// whole cron run dies before checking a single watch. Retry ONLY the run's
// initial query, and ONLY for connection-shaped errors - anything else (bad
// query, schema drift) should still fail fast and loudly.
const DB_CONNECT_ATTEMPTS = 3;
const DB_CONNECT_BACKOFF_MS = [500, 1500]; // delay before attempt 2, attempt 3

function isDbConnectionError(err) {
  // Prisma connection errors: P1001 (can't reach), P1002 (connect timeout).
  // PrismaClientInitializationError carries the code on `errorCode` instead.
  const code = err?.code ?? err?.errorCode;
  if (code === "P1001" || code === "P1002") return true;
  return /Can't reach database server|ECONNREFUSED|ECONNRESET|ETIMEDOUT|Connection terminated/i.test(
    err?.message || ""
  );
}

// Exported only so test-db-retry.mjs can exercise it against fake queries.
export async function withDbConnectRetry(label, fn) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (!isDbConnectionError(err) || attempt >= DB_CONNECT_ATTEMPTS) throw err;
      const delay = DB_CONNECT_BACKOFF_MS[attempt - 1] ?? 1500;
      console.warn(
        `[cron] ${label}: DB connection failed (attempt ${attempt}/${DB_CONNECT_ATTEMPTS}), retrying in ${delay}ms: ${err.message}`
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

// Duffel prices come back in whole currency units (e.g. 512.30 GBP). Everything
// in our DB is pence, so normalise once here.
function toPence(majorUnits) {
  return Math.round(majorUnits * 100);
}

// Update the running average price for a route (keyed by departure, destination,
// and trip type). Called every time a PriceCheck is created, from both user
// watches and house routes. Purely aggregate - never attributed to individuals.
// Both departure and destination IATA are normalized to parent city codes
// (e.g., ICN → SEL, LHR → LON) to prevent data fragmentation between city-code
// and specific-airport-code searches.
// OPTIMIZED: Uses atomic SQL UPSERT to avoid N round-trips (find + maybe update + maybe create).
async function updateRouteAverage(watch, pricePence, departDate, returnDate) {
  const tripType = watch.tripDurationDays ? "return" : "one-way";
  const normalizedDeparture = normalizeDestination(watch.departureIata);
  const normalizedDestination = normalizeDestination(watch.destinationIata);

  const travelDatesJson = travelDatesHelper(departDate, returnDate);

  // Import cuid-like ID generation (or use Postgres extension if available).
  // For now, use a simple approach: concatenate route+tripType to create deterministic key,
  // then generate UUID for new rows. Prisma's cuid would be random, so we skip that.
  // Raw SQL UPSERT: insert or update the route average in a single atomic query.
  // On conflict (existing route), recalculate the running average and track lowest price.
  // IMPORTANT: JSON values must be cast to ::jsonb for Postgres.
  await prisma.$executeRaw`
    INSERT INTO "RouteAverage" (
      "id",
      "departureIata",
      "destinationIata",
      "tripType",
      "averagePricePence",
      "lowestPricePence",
      "lowestPriceTravelDates",
      "count",
      "updatedAt"
    ) VALUES (
      gen_random_uuid(),
      ${normalizedDeparture},
      ${normalizedDestination},
      ${tripType},
      ${pricePence},
      ${pricePence},
      ${travelDatesJson}::jsonb,
      1,
      now()
    )
    ON CONFLICT ("departureIata", "destinationIata", "tripType") DO UPDATE SET
      "averagePricePence" = ROUND(
        ("RouteAverage"."averagePricePence" * "RouteAverage"."count" + ${pricePence})::numeric
        / ("RouteAverage"."count" + 1)
      )::integer,
      "lowestPricePence" = LEAST("RouteAverage"."lowestPricePence", ${pricePence}),
      "lowestPriceTravelDates" = CASE
        WHEN ${pricePence} < "RouteAverage"."lowestPricePence"
        THEN ${travelDatesJson}::jsonb
        ELSE "RouteAverage"."lowestPriceTravelDates"
      END,
      "count" = "RouteAverage"."count" + 1,
      "updatedAt" = now()
  `;
}

// Helper: format travel dates as JSON for SQL insertion, or null if no date.
function travelDatesHelper(departDate, returnDate) {
  if (!departDate) return null;
  return JSON.stringify({
    startDate: departDate,
    endDate: returnDate || null,
  });
}

// Check a single active watch: search the range, always record lastChecked /
// lastResult, and alert (email + Alert row + status) when a fare beats target.
// Never throws - returns a per-watch outcome so one bad watch can't halt the run.
async function checkOne(watch, signal) {
  const route = `${watch.departureIata}→${watch.destinationIata}`;
  try {
    // House routes search a rolling "next N days" window (recalculated each run)
    // so they never age out; normal watches use their fixed departureDate window.
    const { from, to } = watch.isHouseRoute
      ? houseSearchWindow()
      : searchWindow(watch);

    const result = await searchCheapestFlight({
      flyFrom: watch.departureIata,
      flyTo: watch.destinationIata,
      dateFrom: from,
      dateTo: to,
      // Round trip when the watch has a trip duration; the return date is
      // computed per outbound date inside searchCheapestFlight. House routes are
      // one-way (tripDurationDays null).
      tripDurationDays: watch.tripDurationDays ?? undefined,
      durationFlexDays: watch.durationFlexDays,
      // House routes sample fewer dates across their wide 90-day window to keep
      // their (separate) cron well under the time limit.
      maxOutboundDates: watch.isHouseRoute ? HOUSE_SAMPLE_DATES : undefined,
      currency: watch.currency,
      signal,
    });

    if (!result) {
      const nextNoFlightsCount = watch.consecutiveNoFlights + 1;
      const shouldPause = nextNoFlightsCount >= 5;

      const updates = {
        lastCheckedAt: new Date(),
        lastResult: { none: true },
        consecutiveNoFlights: nextNoFlightsCount,
      };

      if (shouldPause && !watch.lastNoFlightsAlertSent) {
        updates.status = "paused";
        updates.pauseReason = "no-flights";
        updates.lastNoFlightsAlertSent = new Date();
      }

      await prisma.watch.update({
        where: { id: watch.id },
        data: updates,
      });

      if (shouldPause && !watch.lastNoFlightsAlertSent) {
        let emailed = false;
        let emailError = null;
        try {
          const user = await prisma.user.findUnique({
            where: { id: watch.userId },
          });
          if (user?.email) {
            await sendNoFlightsEmail({ to: user.email, watch });
            emailed = true;
          }
        } catch (err) {
          emailError = err.message;
        }
        return {
          id: watch.id,
          route,
          outcome: "no-flights-paused",
          emailed,
          emailError,
        };
      }

      return { id: watch.id, route, outcome: "no-flights" };
    }

    const pricePence = toPence(result.price);
    const flightDate = result.departDate ? new Date(result.departDate) : null;

    const lastResult = {
      price: pricePence, // pence
      currency: result.currency,
      departDate: result.departDate,
      returnDate: result.returnDate ?? null,
      tripType: result.tripType,
      airlines: result.airlines,
      // Full structured flight details (airline, flight numbers, times,
      // airports, cabin, offer id/expiry) - booking-flow shape.
      details: result.details ?? null,
    };

    // Append this check to the running price history - every check that found a
    // price, alert or not (and mock-mode checks too, since they return a normal
    // result). lastResult above is still updated as the fast "latest" lookup.
    await prisma.priceCheck.create({
      data: {
        watchId: watch.id,
        pricePence,
        details: result.details ?? null,
      },
    });

    // Update the watch's all-time lowest price if this check is cheaper.
    if (watch.lowestPricePence === null || pricePence < watch.lowestPricePence) {
      try {
        await prisma.watch.update({
          where: { id: watch.id },
          data: { lowestPricePence: pricePence },
        });
      } catch (err) {
        console.error(
          `[cron] lowestPricePence update failed for watch ${watch.id} (${route}): ${err.message}`
        );
        // Continue - this is non-critical, don't fail the whole check
      }
    }

    // Update the route-level running average (shared across all searches,
    // from both user watches and house routes). Pass travel dates for the lowest price.
    try {
      await updateRouteAverage(watch, pricePence, result.departDate, result.returnDate);
    } catch (err) {
      console.error(
        `[cron] route average update failed for watch ${watch.id} (${route}): ${err.message}`
      );
      // Continue - this is aggregate data, don't fail user alert for it
    }

    // House routes are log-only: always record the price above, but never
    // alert/email (there's no user to notify) - so they never "match".
    const matched = !watch.isHouseRoute && pricePence <= watch.maxPrice;

    if (matched) {
      // Create the alert record and email in the same pass, then flip status so
      // we don't email again tomorrow for the same win. Store the full flight
      // details on the alert so history keeps them even as lastResult changes.
      let alert;
      let alertError = null;
      try {
        alert = await prisma.alert.create({
          data: {
            watchId: watch.id,
            price: pricePence,
            flightDate: flightDate ?? new Date(),
            rawResult: result.details ?? null,
          },
        });
      } catch (err) {
        // CRITICAL: Log alert creation failure so we can track when this happens
        alertError = err.message;
        console.error(
          `[cron] ALERT CREATION FAILED for watch ${watch.id} (${route}): ${alertError}. Price was £${(pricePence / 100).toFixed(2)} (matched target ≤ £${(watch.maxPrice / 100).toFixed(2)}).`
        );
        // Still update the watch and continue - a failed alert shouldn't lose the check data
      }

      let emailed = false;
      let emailError = null;
      if (alert) {
        // Only attempt email if alert was created
        try {
          const user = await prisma.user.findUnique({
            where: { id: watch.userId },
          });
          if (user?.email) {
            // Email is deliberately minimal - destination + price only, no flight
            // specifics - to drive the click-through back to Birdie.
            await sendAlertEmail({ to: user.email, watch, pricePence });
            emailed = true;
          }
        } catch (err) {
          emailError = err.message;
        }
      }

      // Reset no-flights counter on any price match (clear pause reason too if set).
      // Update even if alert creation failed - we still want the watch status updated
      try {
        await prisma.watch.update({
          where: { id: watch.id },
          data: {
            status: "alerted",
            lastCheckedAt: new Date(),
            lastResult,
            consecutiveNoFlights: 0,
            pauseReason: watch.pauseReason === "no-flights" ? null : watch.pauseReason,
          },
        });
      } catch (watchUpdateErr) {
        console.error(
          `[cron] watch status update failed for ${watch.id}: ${watchUpdateErr.message}`
        );
      }

      return {
        id: watch.id,
        route,
        outcome: alert ? "alerted" : "alert-creation-failed",
        pricePence,
        alertId: alert?.id,
        emailed,
        emailError,
        alertError,
      };
    }

    // No match - just record the latest cheapest price. Also reset no-flights
    // counter since we found SOMETHING (even if it's over the target).
    await prisma.watch.update({
      where: { id: watch.id },
      data: {
        lastCheckedAt: new Date(),
        lastResult,
        consecutiveNoFlights: 0,
        pauseReason: watch.pauseReason === "no-flights" ? null : watch.pauseReason,
      },
    });
    return { id: watch.id, route, outcome: "checked", pricePence };
  } catch (err) {
    // Run budget reached mid-check - leave lastCheckedAt untouched so this watch
    // sorts to the front (oldest-first) and is prioritised on the next run.
    if (err?.name === "AbortError") {
      return { id: watch.id, route, outcome: "deferred" };
    }
    // Surface the real per-route failure in the server logs (Vercel function
    // logs), not just a count - so we can see WHY a route failed.
    console.error(
      `[cron] ${route} (${watch.id})${watch.isHouseRoute ? " [house]" : ""} failed: ${err.message}`
    );
    // Record the attempt even on failure so lastCheckedAt reflects reality.
    await prisma.watch
      .update({
        where: { id: watch.id },
        data: { lastCheckedAt: new Date() },
      })
      .catch(() => {});
    return { id: watch.id, route, outcome: "error", error: err.message };
  }
}

// Run a set of watches through checkOne in small concurrent batches. When a
// deadline (ms epoch) and signal are given, stops starting new batches past the
// deadline and marks the unreached watches "deferred" - the AbortController cuts
// off any in-flight requests so we never blow the function's time cap.
async function runBatches(watches, { signal, deadlineMs } = {}) {
  const results = [];
  for (let i = 0; i < watches.length; i += CONCURRENCY) {
    if (deadlineMs && Date.now() >= deadlineMs) {
      for (const w of watches.slice(i)) {
        results.push({
          id: w.id,
          route: `${w.departureIata}→${w.destinationIata}`,
          outcome: "deferred",
        });
      }
      break;
    }
    const batch = watches.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map((w) => checkOne(w, signal)));
    results.push(...batchResults);
  }
  return results;
}

// Run watches under the time budget: abort in-flight requests and stop starting
// new ones near the cap, so a run always completes instead of hitting Vercel's
// 60s timeout. Used by both crons.
async function runWithBudget(watches) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RUN_BUDGET_MS);
  try {
    return await runBatches(watches, {
      signal: controller.signal,
      deadlineMs: Date.now() + RUN_BUDGET_MS,
    });
  } finally {
    clearTimeout(timer);
  }
}

function tally(results) {
  return {
    alerted: results.filter((r) => r.outcome === "alerted").length,
    checked: results.filter((r) => r.outcome === "checked").length,
    noFlights: results.filter((r) => r.outcome === "no-flights").length,
    noFlightsPaused: results.filter((r) => r.outcome === "no-flights-paused").length,
    deferred: results.filter((r) => r.outcome === "deferred").length,
    errors: results.filter((r) => r.outcome === "error").length,
  };
}

// Bucket an error message into a coarse type so the summary shows the CAUSE at a
// glance (e.g. { "HTTP 429": 35 } = rate limited; "HTTP 422" = bad code).
function errorType(msg = "") {
  const status = /\((\d{3})[\s)]/.exec(msg);
  if (status) return `HTTP ${status[1]}`;
  if (/API_TOKEN|not set/i.test(msg)) return "config/token";
  if (/abort|timeout/i.test(msg)) return "aborted/timeout";
  if (/fetch failed|ENOTFOUND|ECONNRESET|network/i.test(msg)) return "network";
  return (msg.split(":")[0] || "error").slice(0, 40);
}

// Surface real error detail in the response: a by-type breakdown plus the full
// list of failed routes with their messages (not just a count).
function summarizeErrors(results) {
  const errs = results.filter((r) => r.outcome === "error");
  const errorsByType = {};
  for (const r of errs) {
    const t = errorType(r.error);
    errorsByType[t] = (errorsByType[t] || 0) + 1;
  }
  return {
    errorsByType,
    failures: errs.map((r) => ({ route: r.route, error: r.error })),
  };
}

// Real user watches - the alerting path. Runs in its OWN cron invocation, fully
// isolated from house routes so a house-route slowdown can never delay or break
// user alerts.
export async function checkUserWatches() {
  const active = await withDbConnectRetry("check-watches", () =>
    prisma.watch.findMany({
      where: { status: "active", isHouseRoute: false },
      // Fair rotation: least-recently-checked (and never-checked) first, so if the
      // rate limit means we can't finish, the ones waiting longest go first.
      orderBy: [{ lastCheckedAt: { sort: "asc", nulls: "first" } }],
    })
  );

  // Retire any watch whose search window has already passed BEFORE hitting the
  // API - no point searching for a flight that can no longer exist.
  const expired = active.filter((w) => isWatchExpired(w));
  const live = active.filter((w) => !isWatchExpired(w));

  if (expired.length > 0) {
    await prisma.watch.updateMany({
      where: { id: { in: expired.map((w) => w.id) } },
      data: { status: "expired" },
    });
  }

  // Apply 12-hour minimum re-check interval: skip watches checked within the last
  // 12 hours, even if they're next in the fair-rotation order. This targets ~2
  // checks per watch per day rather than Render's hourly frequency would allow.
  const now = new Date();
  const twelveHoursAgo = new Date(now.getTime() - MIN_CHECK_INTERVAL_MS);
  const eligible = live.filter((w) => {
    if (!w.lastCheckedAt) return true; // never checked, always eligible
    return w.lastCheckedAt <= twelveHoursAgo;
  });
  const throttled = live.filter((w) => w.lastCheckedAt && w.lastCheckedAt > twelveHoursAgo);

  const results = await runWithBudget(eligible);

  return {
    summary: {
      scope: "user",
      total: active.length,
      expired: expired.length,
      throttled: throttled.length,
      checkedNow: eligible.length,
      ...tally(results),
      ...summarizeErrors(results),
    },
    results,
  };
}

// Seeded house routes - log-only price history. Runs in a SEPARATE cron so its
// call volume/latency is completely walled off from user alerts. House routes
// never expire, so there's no expiry pass here.
//
// Only a rotating SLICE runs each invocation (Duffel's rate is too low to do all
// of them in one <60s run). By default the slice rotates by date so a daily cron
// cycles through every route over a few days; pass an explicit batchIndex (e.g.
// from a ?batch= query param) to run a specific slice instead.
export async function checkHouseRoutes({ batchIndex } = {}) {
  // Deterministic order so date-based slicing is stable across runs.
  const all = await withDbConnectRetry("check-house-routes", () =>
    prisma.watch.findMany({
      where: { status: "active", isHouseRoute: true },
      orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }],
    })
  );

  const batchCount = houseBatchCount(all.length);
  const index = Number.isInteger(batchIndex)
    ? ((batchIndex % batchCount) + batchCount) % batchCount
    : houseBatchIndexForDay(batchCount);

  const size = Math.ceil(all.length / batchCount);
  const batch = all.slice(index * size, index * size + size);

  const results = await runWithBudget(batch);
  return {
    summary: {
      scope: "house",
      total: all.length,
      batchIndex: index,
      batchCount,
      inThisBatch: batch.length,
      checkedNow: batch.length,
      ...tally(results),
      ...summarizeErrors(results),
    },
    results,
  };
}
