import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function showLonRomOneWay() {
  // Get the route average
  const route = await prisma.routeAverage.findUnique({
    where: {
      departureIata_destinationIata_tripType: {
        departureIata: "LON",
        destinationIata: "ROM",
        tripType: "one-way",
      }
    }
  });

  console.log("=== LON→ROM One-way Route Average ===");
  console.log(`Count: ${route.count}`);
  console.log(`Average Price: £${(route.averagePricePence / 100).toFixed(2)}`);
  console.log(`Lowest Price: £${(route.lowestPricePence / 100).toFixed(2)}`);
  console.log(`Calculated savings: ${((route.averagePricePence - route.lowestPricePence) / route.averagePricePence * 100).toFixed(1)}%`);
  console.log();

  // Get all price checks for this route
  const priceChecks = await prisma.priceCheck.findMany({
    where: {
      watch: {
        departureIata: "LON",
        destinationIata: "ROM",
        tripDurationDays: null, // one-way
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
    console.log(`  Checked: ${check.checkedAt.toISOString()}`);
    console.log(`  Watch ID: ${check.watchId}`);
  });

  // Calculate what the average should be
  if (priceChecks.length > 0) {
    const sum = priceChecks.reduce((acc, c) => acc + c.pricePence, 0);
    const avg = Math.round(sum / priceChecks.length);
    const actual = Math.min(...priceChecks.map(c => c.pricePence));
    
    console.log();
    console.log("=== Verification ===");
    console.log(`Sum of all checks: £${(sum / 100).toFixed(2)}`);
    console.log(`Calculated average: £${(avg / 100).toFixed(2)} (stored: £${(route.averagePricePence / 100).toFixed(2)})`);
    console.log(`Actual minimum: £${(actual / 100).toFixed(2)} (stored: £${(route.lowestPricePence / 100).toFixed(2)})`);
    
    if (avg === route.averagePricePence) {
      console.log("✓ Average is correct");
    } else {
      console.log("✗ Average MISMATCH");
    }
    
    if (actual === route.lowestPricePence) {
      console.log("✓ Lowest is correct");
    } else {
      console.log(`✗ Lowest MISMATCH: actual ${actual} vs stored ${route.lowestPricePence}`);
    }
  }

  await prisma.$disconnect();
}

showLonRomOneWay().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
