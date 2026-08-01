import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function findBrokenLowest() {
  const routes = await prisma.routeAverage.findMany({
    where: {
      count: { lte: 3 }  // Focus on small-count routes
    },
    orderBy: { count: 'asc' }
  });

  console.log("=== Routes with ≤3 data points and potentially broken lowest prices ===\n");

  const issues = [];

  for (const route of routes) {
    if (!route.lowestPricePence) continue;

    // Impossibility check: lowest can never exceed average
    if (route.lowestPricePence > route.averagePricePence) {
      console.log(`BROKEN: ${route.departureIata}→${route.destinationIata} (${route.tripType})`);
      console.log(`  Count: ${route.count}`);
      console.log(`  Average: £${(route.averagePricePence / 100).toFixed(2)}`);
      console.log(`  Lowest: £${(route.lowestPricePence / 100).toFixed(2)}`);
      console.log(`  Savings: ${((route.averagePricePence - route.lowestPricePence) / route.averagePricePence * 100).toFixed(1)}%`);
      
      // Try to find price checks for this route
      const checks = await prisma.priceCheck.findMany({
        where: {
          watch: {
            departureIata: route.departureIata,
            destinationIata: route.destinationIata,
          }
        },
        include: { watch: true },
        orderBy: { checkedAt: 'asc' }
      });

      if (checks.length > 0) {
        console.log(`  Price checks: ${checks.map(c => `£${(c.pricePence / 100).toFixed(2)}`).join(', ')}`);
        const actualMin = Math.min(...checks.map(c => c.pricePence));
        const actualAvg = Math.round(checks.reduce((sum, c) => sum + c.pricePence, 0) / checks.length);
        console.log(`  Actual min: £${(actualMin / 100).toFixed(2)}, Actual avg: £${(actualAvg / 100).toFixed(2)}`);
      } else {
        console.log(`  No price checks found (orphaned data)`);
      }
      console.log();
      
      issues.push({
        route: `${route.departureIata}→${route.destinationIata} (${route.tripType})`,
        count: route.count,
        storedAvg: route.averagePricePence,
        storedLowest: route.lowestPricePence,
      });
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Total routes with ≤3 data points: ${routes.length}`);
  console.log(`Broken routes found: ${issues.length}`);

  if (issues.length > 0) {
    console.log(`\nBroken routes list:`);
    issues.forEach(i => console.log(`  ${i.route}: ${i.count} checks, avg £${(i.storedAvg/100).toFixed(2)}, lowest £${(i.storedLowest/100).toFixed(2)}`));
  }

  await prisma.$disconnect();
}

findBrokenLowest().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
