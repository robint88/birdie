import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

function calculateSavingsPercent(route) {
  const lowestPrice = route.lowestPricePence ?? route.averagePricePence;
  return route.averagePricePence > 0
    ? ((route.averagePricePence - lowestPrice) / route.averagePricePence) * 100
    : 0;
}

function calculateAverageSavingsPercent(routes) {
  if (routes.length === 0) return 0;
  const routePercentages = routes
    .filter(r => r.averagePricePence > 0)
    .map(r => calculateSavingsPercent(r));
  return routePercentages.length > 0
    ? Math.round((routePercentages.reduce((sum, p) => sum + p, 0) / routePercentages.length) * 100) / 100
    : 0;
}

async function verifySummaryStats() {
  const allRoutes = await prisma.routeAverage.findMany();
  
  const overallSavingsPercent = calculateAverageSavingsPercent(allRoutes);
  const oneWaySavingsPercent = calculateAverageSavingsPercent(allRoutes.filter(r => r.tripType === "one-way"));
  const roundTripSavingsPercent = calculateAverageSavingsPercent(allRoutes.filter(r => r.tripType === "return"));

  console.log("=== Summary Stats Verification ===\n");
  console.log(`Total routes: ${allRoutes.length}`);
  console.log(`One-way routes: ${allRoutes.filter(r => r.tripType === "one-way").length}`);
  console.log(`Round-trip routes: ${allRoutes.filter(r => r.tripType === "return").length}\n`);
  
  console.log("Average Savings % (Normalized Method):");
  console.log(`  Overall:    ${overallSavingsPercent}%`);
  console.log(`  One-way:    ${oneWaySavingsPercent}%`);
  console.log(`  Round-trip: ${roundTripSavingsPercent}%\n`);

  // Show sample breakdown for one-way and round-trip
  const oneWayRoutes = allRoutes.filter(r => r.tripType === "one-way");
  const roundTripRoutes = allRoutes.filter(r => r.tripType === "return");

  if (oneWayRoutes.length > 0) {
    console.log("One-way routes:");
    oneWayRoutes.slice(0, 3).forEach(r => {
      const pct = calculateSavingsPercent(r);
      console.log(`  ${r.departureIata}→${r.destinationIata}: ${pct.toFixed(1)}%`);
    });
    if (oneWayRoutes.length > 3) {
      console.log(`  ... and ${oneWayRoutes.length - 3} more`);
    }
  }

  if (roundTripRoutes.length > 0) {
    console.log("\nRound-trip routes (top 5 by savings %):");
    const sorted = [...roundTripRoutes].sort((a, b) => calculateSavingsPercent(b) - calculateSavingsPercent(a));
    sorted.slice(0, 5).forEach(r => {
      const pct = calculateSavingsPercent(r);
      console.log(`  ${r.departureIata}→${r.destinationIata}: ${pct.toFixed(1)}%`);
    });
  }

  await prisma.$disconnect();
}

verifySummaryStats().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
