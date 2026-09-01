import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

console.log("=== DEBUGGING MAN->TAS WATCH ===\n");

const watch = await prisma.watch.findUnique({
  where: { id: watchId },
  include: { user: true },
});

console.log("WATCH STATE:");
console.log(`  ID: ${watch.id}`);
console.log(`  User: ${watch.user.email}`);
console.log(`  Route: ${watch.departureIata} → ${watch.destinationIata}`);
console.log(`  Target: £${(watch.maxPrice / 100).toFixed(2)}`);
console.log(`  Status: ${watch.status}`);
console.log(`  lowestPricePence (database): £${(watch.lowestPricePence / 100).toFixed(2)}`);
console.log(`  lastResult (latest price): £${(watch.lastResult?.price / 100).toFixed(2) || 'null'}`);
console.log(`  Last checked: ${watch.lastCheckedAt}\n`);

// Get ALL price checks
const allChecks = await prisma.priceCheck.findMany({
  where: { watchId },
  orderBy: { checkedAt: "asc" },
});

console.log(`COMPLETE PRICE HISTORY (${allChecks.length} total checks):`);
console.log("----------------------------------------------");

let minPrice = Infinity;
let minCheck = null;

for (const check of allChecks) {
  const below = check.pricePence <= watch.maxPrice ? "✓ MATCH" : "  above";
  console.log(
    `${check.checkedAt.toISOString().split("T")[0]} ${check.checkedAt.toISOString().split("T")[1].slice(0, 8)} - £${(check.pricePence / 100).toFixed(2)} ${below}`
  );
  
  if (check.pricePence < minPrice) {
    minPrice = check.pricePence;
    minCheck = check;
  }
}

console.log(`\nLowest price in history: £${(minPrice / 100).toFixed(2)}`);
console.log(`When: ${minCheck?.checkedAt}\n`);

// Check for matching prices
const matchingChecks = allChecks.filter(c => c.pricePence <= watch.maxPrice);
console.log(`Checks matching target (≤£${(watch.maxPrice / 100).toFixed(2)}): ${matchingChecks.length}`);
if (matchingChecks.length > 0) {
  console.log("Matching checks:");
  for (const c of matchingChecks) {
    console.log(`  £${(c.pricePence / 100).toFixed(2)} on ${c.checkedAt.toISOString().split("T")[0]}`);
  }
}

// Check alerts
console.log("\n\nALERT HISTORY:");
console.log("----------------------------------------------");
const alerts = await prisma.alert.findMany({
  where: { watchId },
  orderBy: { createdAt: "asc" },
});

if (alerts.length === 0) {
  console.log("❌ NO ALERTS CREATED");
} else {
  console.log(`${alerts.length} alert(s) created:`);
  for (const a of alerts) {
    console.log(`  £${(a.price / 100).toFixed(2)} on ${a.createdAt}`);
  }
}

// THE CRITICAL BUG CHECK
console.log("\n\n🚨 BUG ANALYSIS:");
console.log("----------------------------------------------");

if (minPrice <= watch.maxPrice && matchingChecks.length === 0) {
  console.log("❌ CRITICAL BUG FOUND:");
  console.log(`   - Lowest price found: £${(minPrice / 100).toFixed(2)} (BELOW target of £${(watch.maxPrice / 100).toFixed(2)})`);
  console.log(`   - Yet NO alerts were created`);
  console.log(`   - User would have missed this deal!`);
} else if (watch.lowestPricePence && watch.lowestPricePence > minPrice) {
  console.log("❌ WATCH STATE BUG:");
  console.log(`   - Lowest price in checks: £${(minPrice / 100).toFixed(2)}`);
  console.log(`   - lowestPricePence field: £${(watch.lowestPricePence / 100).toFixed(2)}`);
  console.log(`   - The field is NOT tracking the true minimum!`);
  console.log(`   - This could cause display of wrong "cheapest seen" value`);
} else if (matchingChecks.length > 0 && alerts.length === 0) {
  console.log("❌ ALERT CREATION FAILED:");
  console.log(`   - Found ${matchingChecks.length} matching price checks`);
  console.log(`   - But only ${alerts.length} alerts created`);
  console.log(`   - Alerts are missing for ${matchingChecks.length - alerts.length} matched prices!`);
} else {
  console.log("✓ No obvious bugs detected");
}

await prisma.$disconnect();
