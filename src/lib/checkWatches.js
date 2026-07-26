import { prisma } from "@/lib/prisma";
import { searchCheapestFlight, searchWindow } from "@/lib/duffel";
import { sendAlertEmail } from "@/lib/email";
import { isWatchExpired } from "@/lib/expiry";
import {
  houseSearchWindow,
  HOUSE_SAMPLE_DATES,
  houseBatchCount,
  houseBatchIndexForDay,
} from "@/lib/houseRoutes";

// How many watches to check at once. Tiny at v1 scale; bump this (or swap for a
// proper queue) as the number of active watches grows.
const CONCURRENCY = 5;

// Duffel prices come back in whole currency units (e.g. 512.30 GBP). Everything
// in our DB is pence, so normalise once here.
function toPence(majorUnits) {
  return Math.round(majorUnits * 100);
}

// Check a single active watch: search the range, always record lastChecked /
// lastResult, and alert (email + Alert row + status) when a fare beats target.
// Never throws — returns a per-watch outcome so one bad watch can't halt the run.
async function checkOne(watch) {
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
    });

    if (!result) {
      await prisma.watch.update({
        where: { id: watch.id },
        data: { lastCheckedAt: new Date(), lastResult: { none: true } },
      });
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
      // airports, cabin, offer id/expiry) — booking-flow shape.
      details: result.details ?? null,
    };

    // Append this check to the running price history — every check that found a
    // price, alert or not (and mock-mode checks too, since they return a normal
    // result). lastResult above is still updated as the fast "latest" lookup.
    await prisma.priceCheck.create({
      data: {
        watchId: watch.id,
        pricePence,
        details: result.details ?? null,
      },
    });

    // House routes are log-only: always record the price above, but never
    // alert/email (there's no user to notify) — so they never "match".
    const matched = !watch.isHouseRoute && pricePence <= watch.maxPrice;

    if (matched) {
      // Create the alert record and email in the same pass, then flip status so
      // we don't email again tomorrow for the same win. Store the full flight
      // details on the alert so history keeps them even as lastResult changes.
      const alert = await prisma.alert.create({
        data: {
          watchId: watch.id,
          price: pricePence,
          flightDate: flightDate ?? new Date(),
          rawResult: result.details ?? null,
        },
      });

      let emailed = false;
      let emailError = null;
      try {
        const user = await prisma.user.findUnique({
          where: { id: watch.userId },
        });
        if (user?.email) {
          // Email is deliberately minimal — destination + price only, no flight
          // specifics — to drive the click-through back to Birdie.
          await sendAlertEmail({ to: user.email, watch, pricePence });
          emailed = true;
        }
      } catch (err) {
        emailError = err.message;
      }

      await prisma.watch.update({
        where: { id: watch.id },
        data: {
          status: "alerted",
          lastCheckedAt: new Date(),
          lastResult,
        },
      });

      return {
        id: watch.id,
        route,
        outcome: "alerted",
        pricePence,
        alertId: alert.id,
        emailed,
        emailError,
      };
    }

    // No match — just record the latest cheapest price.
    await prisma.watch.update({
      where: { id: watch.id },
      data: { lastCheckedAt: new Date(), lastResult },
    });
    return { id: watch.id, route, outcome: "checked", pricePence };
  } catch (err) {
    // Surface the real per-route failure in the server logs (Vercel function
    // logs), not just a count — so we can see WHY a route failed.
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

// Run a set of watches through checkOne in small concurrent batches.
async function runBatches(watches) {
  const results = [];
  for (let i = 0; i < watches.length; i += CONCURRENCY) {
    const batch = watches.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(checkOne));
    results.push(...batchResults);
  }
  return results;
}

function tally(results) {
  return {
    alerted: results.filter((r) => r.outcome === "alerted").length,
    checked: results.filter((r) => r.outcome === "checked").length,
    noFlights: results.filter((r) => r.outcome === "no-flights").length,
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

// Real user watches — the alerting path. Runs in its OWN cron invocation, fully
// isolated from house routes so a house-route slowdown can never delay or break
// user alerts.
export async function checkUserWatches() {
  const active = await prisma.watch.findMany({
    where: { status: "active", isHouseRoute: false },
  });

  // Retire any watch whose search window has already passed BEFORE hitting the
  // API — no point searching for a flight that can no longer exist.
  const expired = active.filter((w) => isWatchExpired(w));
  const live = active.filter((w) => !isWatchExpired(w));

  if (expired.length > 0) {
    await prisma.watch.updateMany({
      where: { id: { in: expired.map((w) => w.id) } },
      data: { status: "expired" },
    });
  }

  const results = await runBatches(live);
  return {
    summary: {
      scope: "user",
      total: active.length,
      expired: expired.length,
      checkedNow: live.length,
      ...tally(results),
      ...summarizeErrors(results),
    },
    results,
  };
}

// Seeded house routes — log-only price history. Runs in a SEPARATE cron so its
// call volume/latency is completely walled off from user alerts. House routes
// never expire, so there's no expiry pass here.
//
// Only a rotating SLICE runs each invocation (Duffel's rate is too low to do all
// of them in one <60s run). By default the slice rotates by date so a daily cron
// cycles through every route over a few days; pass an explicit batchIndex (e.g.
// from a ?batch= query param) to run a specific slice instead.
export async function checkHouseRoutes({ batchIndex } = {}) {
  // Deterministic order so date-based slicing is stable across runs.
  const all = await prisma.watch.findMany({
    where: { status: "active", isHouseRoute: true },
    orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }],
  });

  const batchCount = houseBatchCount(all.length);
  const index = Number.isInteger(batchIndex)
    ? ((batchIndex % batchCount) + batchCount) % batchCount
    : houseBatchIndexForDay(batchCount);

  const size = Math.ceil(all.length / batchCount);
  const batch = all.slice(index * size, index * size + size);

  const results = await runBatches(batch);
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
