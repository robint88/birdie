import { prisma } from "@/lib/prisma";
import { sendDigestEmail } from "@/lib/email";

const DAY_MS = 24 * 60 * 60 * 1000;

// Find all users with active watches and price history in the last 14 days,
// then send them a digest email. Logs failures but doesn't crash the whole run.
// If testEmail is provided, only process that one user (for safe testing).
// OPTIMIZED: Replaced N+1 query pattern (1 user fetch + N watch fetches + N*W price fetches)
// with two aggregated queries: fetch all users and their watches in one pass with pricing,
// then group/send. Reduces ~400 queries to ~2-3 for typical 100-user/300-watch dataset.
export async function sendDigestEmails({ testEmail } = {}) {
  const last14days = new Date(Date.now() - 14 * DAY_MS);

  // OPTIMIZED: Fetch all relevant users with their active watches and cheapest prices
  // in a single aggregated query using Prisma's rich query engine. This eliminates
  // the nested loop structure that caused the N+1 pattern.
  const usersWithWatches = await prisma.user.findMany({
    where: {
      clerkId: { not: "house-routes-system" },
      ...(testEmail ? { email: testEmail } : {}),
      watches: {
        some: {
          status: "active",
          priceChecks: {
            some: { checkedAt: { gte: last14days } },
          },
        },
      },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      watches: {
        where: { status: "active" },
        select: {
          id: true,
          departureCity: true,
          destinationCity: true,
          maxPrice: true,
          currency: true,
          priceChecks: {
            where: { checkedAt: { gte: last14days } },
            orderBy: { pricePence: "asc" },
            take: 1,
            select: { pricePence: true },
          },
        },
      },
    },
  });

  const results = {
    sent: 0,
    skipped: 0,
    errors: [],
  };

  for (const user of usersWithWatches) {
    try {
      // Filter to only watches that have price history in the window.
      // (We filtered in the query above, but verify here for safety.)
      const watchesWithData = user.watches
        .filter((watch) => watch.priceChecks.length > 0)
        .map((watch) => ({
          watch: {
            id: watch.id,
            departureCity: watch.departureCity,
            destinationCity: watch.destinationCity,
            maxPrice: watch.maxPrice,
            currency: watch.currency,
          },
          cheapestPence: watch.priceChecks[0].pricePence,
          currency: watch.currency,
        }));

      if (watchesWithData.length === 0) {
        // User's active watches have no price history in the window, skip.
        results.skipped += 1;
        continue;
      }

      // Send the digest to this user.
      await sendDigestEmail({
        to: user.email,
        name: user.firstName,
        watches: watchesWithData,
      });

      results.sent += 1;
    } catch (err) {
      console.error(`[digest] user ${user.id} (${user.email}) failed: ${err.message}`);
      results.errors.push({
        userId: user.id,
        email: user.email,
        error: err.message,
      });
    }
  }

  return results;
}
