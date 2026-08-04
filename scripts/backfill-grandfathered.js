/**
 * Backfill script: Mark all existing users as grandfathered in
 * This ensures existing users are not locked out when subscriptions launch.
 * Run once before making isSubscribed gate live.
 *
 * Usage: node scripts/backfill-grandfathered.js
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function backfill() {
  console.log("🚀 Starting grandfathering backfill...\n");

  try {
    // Get count before
    const countBefore = await prisma.user.count();
    console.log(`Total users in database: ${countBefore}`);

    // Mark all users as grandfathered (permanent free access)
    const result = await prisma.user.updateMany({
      data: {
        isGrandfathered: true,
      },
    });

    console.log(`\n✓ Successfully marked ${result.count} users as grandfathered`);

    // Verify
    const grandfatheredCount = await prisma.user.count({
      where: { isGrandfathered: true },
    });

    const subscribedCount = await prisma.user.count({
      where: { isSubscribed: true },
    });

    console.log(`\nVerification:`);
    console.log(`  Grandfathered users: ${grandfatheredCount}`);
    console.log(`  Subscribed users: ${subscribedCount}`);
    console.log(`  Total: ${grandfatheredCount + subscribedCount}`);

    if (grandfatheredCount === countBefore) {
      console.log(
        "\n✅ SUCCESS: All existing users are now grandfathered in and have permanent free access."
      );
    } else {
      console.error(
        `\n❌ ERROR: Expected ${countBefore} grandfathered users, but got ${grandfatheredCount}`
      );
      process.exit(1);
    }
  } catch (err) {
    console.error("❌ Backfill failed:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

backfill();
