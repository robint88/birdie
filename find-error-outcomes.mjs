import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// The 4 affected watch IDs
const affectedWatches = [
  "cmt8vurk80001jo04kchus892",
  "cmseu2e130001l504mzeqjpbl",
  "cmt6ziph50001la04yisjvsux",
  "cmt6zk1ws0003la04vd7mz3ua",
];

console.log("HYPOTHESIS: checkOne is throwing an error before reaching alert.create()");
console.log("============================================================================\n");

for (const watchId of affectedWatches) {
  const watch = await prisma.watch.findUnique({
    where: { id: watchId },
  });
  
  const checks = await prisma.priceCheck.findMany({
    where: { watchId },
    orderBy: { checkedAt: "asc" },
  });
  
  if (checks.length === 0) continue;
  
  console.log(`\nWatch: ${watchId}`);
  console.log(`  Range: ${checks[0].checkedAt.toISOString().split("T")[0]} to ${checks[checks.length-1].checkedAt.toISOString().split("T")[0]}`);
  console.log(`  Checks: ${checks.length}`);
  
  // Count matching checks
  const matching = checks.filter(c => c.pricePence <= watch.maxPrice).length;
  console.log(`  Matching: ${matching}`);
  
  // The issue: if checkOne was throwing an error, the check would still create a PriceCheck (line 265)
  // but NOT create an Alert (line 293). So we'd have checks but no alerts.
  // This is exactly what we see!
  
  console.log(`  Status: ${watch.status}`);
  console.log(`  → If status was "active" → checkOne must have returned error or the alert creation failed\n`);
}

console.log("CRITICAL REALIZATION:");
console.log("====================");
console.log("PriceCheck.create() (line 265) happens BEFORE the alert (line 293)");
console.log("So if ANY error occurs between lines 274-292, we get:");
console.log("  ✓ PriceCheck created");
console.log("  ✗ Alert NOT created");
console.log("  ✓ Watch status unchanged (stays 'active')\n");

console.log("This matches EXACTLY what we observe in all 4 watches!");
console.log("Something is throwing an error at lines 274-283.");
console.log("Most likely candidates:");
console.log("  1. Line 275: watch.update() fails (watchId issue?)");
console.log("  2. Line 283: updateRouteAverage() fails (database issue?)");
console.log("  3. Line 287: matched condition evaluation fails (unlikely)\n");

await prisma.$disconnect();
