import { PrismaClient } from "@prisma/client";

// Import the updateRouteAverage function
import { checkUserWatches } from "./src/lib/checkWatches.js";

// Actually, I can't import the function easily. Let me just test the logic directly.
// The issue is likely in the raw SQL (in the current reverted code, it should be the findUnique+update pattern)

const prisma = new PrismaClient();

console.log("TESTING updateRouteAverage WITH AUG 20 DATA:");
console.log("============================================\n");

const watch = {
  id: "cmseu2e130001l504mzeqjpbl",
  departureIata: "MAN",
  destinationIata: "TAS",
  tripDurationDays: 8, // Return trip
};

const pricePence = 58654; // £586.54
const departDate = "2026-09-23";
const returnDate = "2026-10-01";

console.log("Input data:");
console.log(`  Watch: ${watch.id}`);
console.log(`  Route: ${watch.departureIata}->${watch.destinationIata}`);
console.log(`  Trip: ${watch.tripDurationDays} days`);
console.log(`  Price: £${(pricePence/100).toFixed(2)}`);
console.log(`  Dates: ${departDate} to ${returnDate}\n`);

// Manually test the updateRouteAverage logic (from the OLD reverted code)
const tripType = watch.tripDurationDays ? "return" : "one-way";
const normalizedDeparture = watch.departureIata; // Simplified, actual code maps to cities
const normalizedDestination = watch.destinationIata;

console.log("Testing route average update logic:\n");

try {
  // First: findUnique to see if route exists
  let existing = await prisma.routeAverage.findUnique({
    where: {
      departureIata_destinationIata_tripType: {
        departureIata: normalizedDeparture,
        destinationIata: normalizedDestination,
        tripType,
      },
    },
  });
  
  console.log(`✓ findUnique succeeded`);
  console.log(`  Existing route: ${existing ? `yes (count=${existing.count}, avg=£${(existing.averagePricePence/100).toFixed(2)})` : "no"}\n`);
  
  // Second: update or create
  if (existing) {
    console.log("Testing update path...");
    const newCount = existing.count + 1;
    const newAverage = Math.round(
      (existing.averagePricePence * existing.count + pricePence) / newCount
    );
    
    const result = await prisma.routeAverage.update({
      where: {
        departureIata_destinationIata_tripType: {
          departureIata: normalizedDeparture,
          destinationIata: normalizedDestination,
          tripType,
        },
      },
      data: {
        averagePricePence: newAverage,
        lowestPricePence: Math.min(existing.lowestPricePence || pricePence, pricePence),
        count: newCount,
      },
    });
    
    console.log(`✓ update succeeded\n`);
  } else {
    console.log("Testing create path...");
    const result = await prisma.routeAverage.create({
      data: {
        departureIata: normalizedDeparture,
        destinationIata: normalizedDestination,
        tripType,
        averagePricePence: pricePence,
        lowestPricePence: pricePence,
        count: 1,
      },
    });
    console.log(`✓ create succeeded\n`);
  }
  
  console.log("✓ updateRouteAverage logic works fine - NOT the source of the error!");
  
} catch (err) {
  console.log(`❌ updateRouteAverage FAILED!\n`);
  console.log(`Error: ${err.message}`);
  console.log(`Code: ${err.code}\n`);
  console.log("THIS COULD BE THE BUG!");
  console.log("If this error happens during checkOne, it would:");
  console.log("  - Create the PriceCheck (before the error)");
  console.log("  - Throw error before creating Alert");
  console.log("  - Leave watch in 'active' status");
  console.log("  - Result: Exactly the bug pattern we see!\n");
}

await prisma.$disconnect();
