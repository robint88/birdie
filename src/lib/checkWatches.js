import { prisma } from "@/lib/prisma";
import {
  searchCheapestFlight,
  searchWindow,
  returnWindow,
} from "@/lib/tequila";
import { sendAlertEmail } from "@/lib/email";

// How many watches to check at once. Tiny at v1 scale; bump this (or swap for a
// proper queue) as the number of active watches grows.
const CONCURRENCY = 5;

// Tequila prices come back in whole currency units (e.g. 512 GBP). Everything in
// our DB is pence, so normalise once here.
function toPence(tequilaPrice) {
  return Math.round(tequilaPrice * 100);
}

// Check a single active watch: search the range, always record lastChecked /
// lastResult, and alert (email + Alert row + status) when a fare beats target.
// Never throws — returns a per-watch outcome so one bad watch can't halt the run.
async function checkOne(watch) {
  try {
    const { from, to } = searchWindow(watch);
    const ret = returnWindow(watch); // null for one-way watches

    const result = await searchCheapestFlight({
      flyFrom: watch.departureIata,
      flyTo: watch.destinationIata,
      dateFrom: from,
      dateTo: to,
      returnFrom: ret?.from,
      returnTo: ret?.to,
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
      deepLink: result.deepLink,
      airlines: result.airlines,
    };

    const matched = pricePence <= watch.maxPrice;

    if (matched) {
      // Create the alert record and email in the same pass, then flip status so
      // we don't email again tomorrow for the same win.
      const alert = await prisma.alert.create({
        data: {
          watchId: watch.id,
          price: pricePence,
          flightDate: flightDate ?? new Date(),
          rawResult: result.raw ?? null,
        },
      });

      let emailed = false;
      let emailError = null;
      try {
        const user = await prisma.user.findUnique({
          where: { id: watch.userId },
        });
        if (user?.email) {
          await sendAlertEmail({
            to: user.email,
            watch,
            pricePence,
            flightDate: flightDate ?? new Date(),
            returnDate: result.returnDate ? new Date(result.returnDate) : null,
          });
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
  const watches = await prisma.watch.findMany({ where: { status: "active" } });

  const results = [];
  for (let i = 0; i < watches.length; i += CONCURRENCY) {
    const batch = watches.slice(i, i + CONCURRENCY);
    const batchResults = await Promise.all(batch.map(checkOne));
    results.push(...batchResults);
  }

  const summary = {
    total: watches.length,
    alerted: results.filter((r) => r.outcome === "alerted").length,
    checked: results.filter((r) => r.outcome === "checked").length,
    noFlights: results.filter((r) => r.outcome === "no-flights").length,
    errors: results.filter((r) => r.outcome === "error").length,
  };

  return { summary, results };
}
