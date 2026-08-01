import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function showRealRouteData() {
  const routes = await prisma.routeAverage.findMany({
    orderBy: { count: 'desc' },
    take: 10,
  });

  console.log("Route | Trip Type | Avg Price | Lowest Price | Savings %");
  console.log("-".repeat(65));

  routes.forEach(route => {
    const lowestPrice = route.lowestPricePence ?? route.averagePricePence;
    const savingsPercent =
      route.averagePricePence > 0
        ? Math.round(
            ((route.averagePricePence - lowestPrice) /
              route.averagePricePence) *
              1000
          ) / 10
        : 0;
    
    const avgStr = `£${(route.averagePricePence / 100).toFixed(2)}`;
    const lowestStr = `£${(lowestPrice / 100).toFixed(2)}`;
    const savingsStr = savingsPercent.toFixed(1) + "%";
    const routeName = `${route.departureIata}→${route.destinationIata}`;
    const tripType = route.tripType === 'return' ? 'Round' : 'One-way';
    
    console.log(
      `${routeName.padEnd(10)} | ${tripType.padEnd(9)} | ${avgStr.padEnd(9)} | ${lowestStr.padEnd(12)} | ${savingsStr}`
    );
  });

  // Specifically show London→Seoul
  console.log("\n--- London→Seoul Breakdown ---");
  const lonSel = await prisma.routeAverage.findMany({
    where: {
      departureIata: "LON",
      destinationIata: "SEL",
    }
  });

  lonSel.forEach(route => {
    const lowestPrice = route.lowestPricePence ?? route.averagePricePence;
    const savingsPercent =
      route.averagePricePence > 0
        ? Math.round(
            ((route.averagePricePence - lowestPrice) /
              route.averagePricePence) *
              1000
          ) / 10
        : 0;
    
    console.log(`\nType: ${route.tripType === 'return' ? 'Round-trip' : 'One-way'}`);
    console.log(`Samples: ${route.count}`);
    console.log(`Average: £${(route.averagePricePence / 100).toFixed(2)}`);
    console.log(`Lowest: £${(lowestPrice / 100).toFixed(2)}`);
    console.log(`Savings: ${savingsPercent.toFixed(1)}%`);
  });

  await prisma.$disconnect();
}

showRealRouteData().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
