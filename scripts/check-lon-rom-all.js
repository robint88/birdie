import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function showLonRomAll() {
  // Get ALL route averages for LON→ROM
  const routes = await prisma.routeAverage.findMany({
    where: {
      departureIata: "LON",
      destinationIata: "ROM",
    }
  });

  console.log("=== LON→ROM Routes (all trip types) ===");
  routes.forEach(route => {
    console.log(`${route.tripType}: avg £${(route.averagePricePence / 100).toFixed(2)}, lowest £${(route.lowestPricePence / 100).toFixed(2)}, count ${route.count}`);
  });
  console.log();

  // Get all watches for LON→ROM
  const watches = await prisma.watch.findMany({
    where: {
      departureIata: "LON",
      destinationIata: "ROM",
    }
  });

  console.log(`=== Watches for LON→ROM (${watches.length} total) ===`);
  watches.forEach(w => {
    console.log(`Watch ${w.id}:`);
    console.log(`  Trip type: ${w.tripDurationDays ? `round-trip (${w.tripDurationDays} days)` : "one-way"}`);
    console.log(`  Max price: £${(w.maxPrice / 100).toFixed(2)}`);
  });
  console.log();

  // Get all price checks for LON→ROM (any trip type)
  const priceChecks = await prisma.priceCheck.findMany({
    where: {
      watch: {
        departureIata: "LON",
        destinationIata: "ROM",
      }
    },
    include: {
      watch: true,
    },
    orderBy: { checkedAt: 'asc' },
  });

  console.log(`=== All Price Checks (${priceChecks.length} total) ===`);
  priceChecks.forEach((check, idx) => {
    console.log(`Check ${idx + 1}:`);
    console.log(`  Price: £${(check.pricePence / 100).toFixed(2)}`);
    console.log(`  Trip type: ${check.watch.tripDurationDays ? "round-trip" : "one-way"}`);
    console.log(`  Checked: ${check.checkedAt.toISOString()}`);
    console.log(`  Watch ID: ${check.watchId}`);
  });

  if (priceChecks.length > 0) {
    // Group by trip type
    const oneWayChecks = priceChecks.filter(c => !c.watch.tripDurationDays);
    const roundTripChecks = priceChecks.filter(c => c.watch.tripDurationDays);
    
    console.log();
    console.log("=== Breakdown ===");
    if (oneWayChecks.length > 0) {
      const prices = oneWayChecks.map(c => c.pricePence);
      const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
      const min = Math.min(...prices);
      console.log(`One-way: ${oneWayChecks.length} checks`);
      console.log(`  Prices: ${prices.map(p => (p/100).toFixed(2)).join(', ')}`);
      console.log(`  Calculated avg: £${(avg / 100).toFixed(2)}`);
      console.log(`  Calculated min: £${(min / 100).toFixed(2)}`);
    }
    if (roundTripChecks.length > 0) {
      const prices = roundTripChecks.map(c => c.pricePence);
      const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
      const min = Math.min(...prices);
      console.log(`Round-trip: ${roundTripChecks.length} checks`);
      console.log(`  Prices: ${prices.map(p => (p/100).toFixed(2)).join(', ')}`);
      console.log(`  Calculated avg: £${(avg / 100).toFixed(2)}`);
      console.log(`  Calculated min: £${(min / 100).toFixed(2)}`);
    }
  }

  await prisma.$disconnect();
}

showLonRomAll().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
