import { prisma } from "@/lib/prisma";
import { sendDigestEmail } from "@/lib/email";

const DAY_MS = 24 * 60 * 60 * 1000;

// Find all users with active watches and price history in the last 14 days,
// then send them a digest email. Logs failures but doesn't crash the whole run.
// If testEmail is provided, only process that one user (for safe testing).
export async function sendDigestEmails({ testEmail } = {}) {
  const last14days = new Date(Date.now() - 14 * DAY_MS);

  // Get users (excluding house routes system user). If testEmail is set, only that one.
  const users = await prisma.user.findMany({
    where: {
      clerkId: { not: "house-routes-system" },
      ...(testEmail ? { email: testEmail } : {}),
    },
    select: { id: true, email: true, clerkId: true },
  });

  const results = {
    sent: 0,
    skipped: 0,
    errors: [],
  };

  for (const user of users) {
    try {
      // Find all active watches for this user.
      const watches = await prisma.watch.findMany({
        where: { userId: user.id, status: "active" },
        select: { id: true, departureCity: true, destinationCity: true, maxPrice: true, currency: true },
      });

      if (watches.length === 0) {
        // User has no active watches, skip entirely.
        results.skipped += 1;
        continue;
      }

      // For each watch, find the cheapest price in the last 14 days.
      const watchesWithData = [];
      for (const watch of watches) {
        const cheapest = await prisma.priceCheck.findFirst({
          where: {
            watchId: watch.id,
            checkedAt: { gte: last14days },
          },
          orderBy: { pricePence: "asc" },
          select: { pricePence: true },
        });

        if (cheapest) {
          watchesWithData.push({
            watch,
            cheapestPence: cheapest.pricePence,
            currency: watch.currency,
          });
        }
      }

      if (watchesWithData.length === 0) {
        // User's active watches have no price history in the window, skip entirely.
        results.skipped += 1;
        continue;
      }

      // Send the digest to this user.
      const firstName = user.clerkId?.split("_")[0] || null; // simple extraction, falls back to null
      await sendDigestEmail({
        to: user.email,
        name: firstName,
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
