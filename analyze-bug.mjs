import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

const watch = await prisma.watch.findUnique({
  where: { id: watchId },
});

console.log("WATCH STATUS ANALYSIS:");
console.log("======================");
console.log(`Current status: ${watch.status}`);
console.log(`Current lowestPricePence: £${(watch.lowestPricePence/100).toFixed(2)}`);
console.log(`Last checked: ${watch.lastCheckedAt}\n`);

// The matching prices were Aug 20-27
// Lowest was Aug 20 at 18:05 (£586.54)
// Let's check: when did lowestPricePence last get updated?

// If an alert was created on Aug 20, the watch status should have changed to "alerted"
// and subsequent checks would... what? Let me re-read the checkOne logic

// Actually, looking at checkOne - after creating an alert, it sets:
// status: "alerted"

// But the current watch status is "active", not "alerted"

// This means either:
// 1. No alert was created at all (the matched condition was false)
// 2. An alert was created but then something reset the status back to "active"

console.log("HYPOTHESIS: Why alerts didn't fire");
console.log("===================================\n");

// Check: is this watch perhaps paused at some point?
// Check the watch update history - look at the most recent checks and their outcomes

const allChecks = await prisma.priceCheck.findMany({
  where: { watchId },
  orderBy: { checkedAt: "asc" },
});

console.log("THEORY 1: Was the watch paused during Aug 20-27?");
console.log("-");
console.log("If watch was paused, it wouldn't be in the checks at all");
console.log(`Found ${allChecks.length} checks total - watch was being checked\n`);

console.log("THEORY 2: Watch status stuck at 'active' instead of 'alerted'");
console.log("-");
console.log(`Current status: ${watch.status}`);
if (watch.status === "active") {
  console.log("⚠ Status is 'active', not 'alerted'");
  console.log("This means either:");
  console.log("  A) Alert creation failed on Aug 20");
  console.log("  B) Alert creation succeeded but status wasn't updated");
  console.log("  C) Something reset status back to 'active' after alert\n");
}

console.log("THEORY 3: The matched condition was false");
console.log("-");
console.log("Check: is watch.isHouseRoute = true?");
console.log(`watch.isHouseRoute: ${watch.isHouseRoute}\n`);

// Check if watch was marked with isHouseRoute
if (watch.isHouseRoute) {
  console.log("🚨 FOUND THE BUG!");
  console.log("This watch is marked as a HOUSE ROUTE");
  console.log("In checkOne line 264:");
  console.log("  const matched = !watch.isHouseRoute && pricePence <= watch.maxPrice;");
  console.log("If isHouseRoute=true, then matched will ALWAYS be false");
  console.log("House routes never trigger alerts per design");
} else {
  console.log("✓ isHouseRoute: false (correct)\n");
}

// The most suspicious thing: lowestPricePence is £652.30
// But lowest price checked was £586.54
// If lowestPricePence was being updated on each check, it should be £586.54
console.log("THEORY 4: lowestPricePence tracking failure");
console.log("-");
console.log(`Expected lowestPricePence: £${(allChecks.reduce((min, c) => Math.min(min, c.pricePence), Infinity)/100).toFixed(2)}`);
console.log(`Actual lowestPricePence: £${(watch.lowestPricePence/100).toFixed(2)}`);
if (watch.lowestPricePence > 58654) { // £586.54
  console.log("❌ lowestPricePence is NOT tracking the minimum price");
  console.log("This means the watch update logic isn't updating this field correctly\n");
}

await prisma.$disconnect();
