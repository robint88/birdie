import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("SCANNING ALL WATCHES FOR THE BUG PATTERN:");
console.log("=========================================\n");
console.log("Looking for: PriceCheck at/below target, but NO corresponding Alert\n");

// Get all watches with their lowest prices
const watches = await prisma.watch.findMany({
  where: { isHouseRoute: false },
  include: {
    priceChecks: {
      select: { pricePence: true },
      orderBy: { checkedAt: "asc" },
      take: 1,
    },
    alerts: {
      select: { price: true },
    },
  },
});

let bugsFound = 0;

for (const watch of watches) {
  if (watch.priceChecks.length === 0 || watch.alerts.length > 0) {
    continue; // Skip watches with no checks or that already have alerts
  }
  
  const lowestCheck = Math.min(...watch.priceChecks.map(p => p.pricePence));
  
  // Check if there are ANY checks below target
  const matchingChecks = await prisma.priceCheck.findMany({
    where: {
      watchId: watch.id,
      pricePence: { lte: watch.maxPrice },
    },
    select: { pricePence: true, checkedAt: true },
  });
  
  if (matchingChecks.length > 0 && watch.alerts.length === 0) {
    bugsFound++;
    console.log(`\n🚨 BUG FOUND #${bugsFound}:`);
    console.log(`   Watch: ${watch.id}`);
    console.log(`   Target: £${(watch.maxPrice / 100).toFixed(2)}`);
    console.log(`   Matching checks: ${matchingChecks.length}`);
    console.log(`   Lowest: £${(Math.min(...matchingChecks.map(c => c.pricePence)) / 100).toFixed(2)}`);
    console.log(`   Alerts created: ${watch.alerts.length}`);
    console.log(`   Status: ${watch.status}`);
  }
}

if (bugsFound === 0) {
  console.log("✓ No other watches found with this pattern");
  console.log("  (MAN->TAS watch appears to be isolated incident)\n");
} else {
  console.log(`\n\n⚠ CRITICAL: Found ${bugsFound} watches with the same bug!`);
  console.log("Alert creation is failing on multiple watches, not just one.\n");
}

await prisma.$disconnect();
