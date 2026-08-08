import { prisma } from "@/lib/prisma";
import { sendDealsAnnouncementEmail } from "@/lib/email";

// Send deals announcement to all users. If testEmail is provided, only that one.
export async function sendDealsAnnouncements({ testEmail } = {}) {
  // Get all users (excluding house routes system user).
  // If testEmail is set, only that one.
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
      // Extract first name from clerkId if available
      const firstName = user.clerkId?.split("_")[0] || null;

      await sendDealsAnnouncementEmail({
        to: user.email,
        name: firstName,
      });

      results.sent += 1;
    } catch (err) {
      console.error(
        `[deals-announcement] user ${user.id} (${user.email}) failed: ${err.message}`
      );
      results.errors.push({
        userId: user.id,
        email: user.email,
        error: err.message,
      });
    }
  }

  return results;
}
