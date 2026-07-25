import { prisma } from "@/lib/prisma";
import { searchCheapestFlight, searchWindow } from "@/lib/duffel";
import { sendAlertEmail } from "@/lib/email";
import { isWatchExpired } from "@/lib/expiry";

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
  try {
    const { from, to } = searchWindow(watch);

    const result = await searchCheapestFlight({
      flyFrom: watch.departureIata,
      flyTo: watch.destinationIata,
      dateFrom: from,
      dateTo: to,
      // Round trip when the watch has a trip duration; the return date is
      // computed per outbound date inside searchCheapestFlight.
      tripDurationDays: watch.tripDurationDays ?? undefined,
      durationFlexDays: watch.durationFlexDays,
      currency: watch.currency,
    });

    if (!result) {
      await prisma.watch.update({
        where: { id: watch.id },
        data: { lastCheckedAt: new Date(), lastResult: { none: true } },
      });
      return { id: watch.id, outcome: "no-flights" };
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

    const matched = pricePence <= watch.maxPrice;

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
    return { id: watch.id, outcome: "checked", pricePence };
  } catch (err) {
    // Record the attempt even on failure so lastCheckedAt reflects reality.
    await prisma.watch
      .update({
        where: { id: watch.id },
        data: { lastCheckedAt: new Date() },
      })
      .catch(() => {});
    return { id: watch.id, outcome: "error", error: err.message };
  }
}

// Run one full pass over all active watches, in small concurrent batches.
export async function checkAllWatches() {
  const active = await prisma.watch.findMany({ where: { status: "active" } });

  // Retire any watch whose search window has already passed BEFORE hitting the
  // API — no point searching for a flight that can no longer exist. These are
  // flipped to "expired" in one write and never reach Duffel.
  const expired = active.filter((w) => isWatchExpired(w));
  const live = active.filter((w) => !isWatchExpired(w));

  if (expired.length > 0) {
    await prisma.watch.updateMany({
      where: { id: { in: expired.map((w) => w.id) } },
      data: { status: "expired" },
    });
  }

  const results = [];
  for (let i = 0; i < live.length; i += CONCURRENCY) {
    const batch = live.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(checkOne));
    results.push(...batchResults);
  }

  const summary = {
    total: active.length,
    expired: expired.length,
    checkedNow: live.length,
    alerted: results.filter((r) => r.outcome === "alerted").length,
    checked: results.filter((r) => r.outcome === "checked").length,
    noFlights: results.filter((r) => r.outcome === "no-flights").length,
    errors: results.filter((r) => r.outcome === "error").length,
  };

  return { summary, results };
}
