import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("DETAILED DATA ON ALL 4 AFFECTED WATCHES:");
console.log("========================================\n");

const watchIds = [
  "cmt8vurk80001jo04kchus892",
  "cmseu2e130001l504mzeqjpbl",
  "cmt6ziph50001la04yisjvsux",
  "cmt6zk1ws0003la04vd7mz3ua",
];

for (let i = 0; i < watchIds.length; i++) {
  const watchId = watchIds[i];
  
  const watch = await prisma.watch.findUnique({
    where: { id: watchId },
    include: { user: true },
  });
  
  const checks = await prisma.priceCheck.findMany({
    where: { watchId },
    orderBy: { checkedAt: "asc" },
  });
  
  const matchingChecks = checks.filter(c => c.pricePence <= watch.maxPrice);
  const lowestCheck = matchingChecks.length > 0 
    ? matchingChecks.reduce((min, c) => c.pricePence < min.pricePence ? c : min)
    : null;
  
  const savings = lowestCheck 
    ? watch.maxPrice - lowestCheck.pricePence
    : 0;
  
  console.log(`WATCH ${i + 1}:`);
  console.log(`  User: ${watch.user.email}`);
  console.log(`  Route: ${watch.departureIata} → ${watch.destinationIata}`);
  console.log(`  Departure: ${watch.departureDate}`);
  console.log(`  Target price: £${(watch.maxPrice / 100).toFixed(2)}`);
  
  if (matchingChecks.length > 0) {
    console.log(`  \n  MATCHING PRICES FOUND:`);
    console.log(`  Lowest price: £${(lowestCheck.pricePence / 100).toFixed(2)}`);
    console.log(`  Savings vs target: £${(savings / 100).toFixed(2)}`);
    console.log(`  Date found: ${lowestCheck.checkedAt.toISOString().split("T")[0]}`);
    console.log(`  Total matching checks: ${matchingChecks.length}`);
    console.log(`  Matching price range: £${(Math.min(...matchingChecks.map(c => c.pricePence)) / 100).toFixed(2)} - £${(Math.max(...matchingChecks.map(c => c.pricePence)) / 100).toFixed(2)}`);
    console.log(`  Alerts created: 0 (BUG)`);
    console.log(`  Status: ${watch.status} (should be 'alerted' if alert had worked)`);
    console.log(`  Check range: ${checks[0].checkedAt.toISOString().split("T")[0]} to ${checks[checks.length-1].checkedAt.toISOString().split("T")[0]}`);
  } else {
    console.log(`  Status: ${watch.status}`);
    console.log(`  No matching checks found`);
  }
  
  console.log("\n");
}

await prisma.$disconnect();
