import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("TESTING updateRouteAverage LOGIC WITH AUG 20 DATA:");
console.log("===================================================\n");

const tripType = "return";
const normalizedDeparture = "MAN";
const normalizedDestination = "TAS";
const pricePence = 58654;

console.log("Step 1: Find existing route average\n");

try {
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
  
  console.log("Step 2: Update or create route average\n");
  
  if (existing) {
    console.log("Path: UPDATE (route already exists)");
    console.log(`  Old count: ${existing.count}`);
    console.log(`  Old avg: £${(existing.averagePricePence/100).toFixed(2)}`);
    
    const newCount = existing.count + 1;
    const newAverage = Math.round(
      (existing.averagePricePence * existing.count + pricePence) / newCount
    );
    
    console.log(`  New count: ${newCount}`);
    console.log(`  New avg: £${(newAverage/100).toFixed(2)}`);
    console.log(`  New lowest: £${Math.min(existing.lowestPricePence || pricePence, pricePence)/100}`);
    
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
    
    console.log(`\n✓ Update succeeded!\n`);
  }
  
  console.log("✓ NO ERRORS - updateRouteAverage is NOT the problem\n");
  
} catch (err) {
  console.log(`\n❌ ERROR OCCURRED!\n`);
  console.log(`Type: ${err.constructor.name}`);
  console.log(`Code: ${err.code}`);
  console.log(`Message: ${err.message}\n`);
  
  console.log("THIS IS LIKELY THE ROOT CAUSE!");
  console.log("When this error occurs during checkOne:");
  console.log("  1. PriceCheck IS created (happens before the error)");
  console.line("  2. Error is thrown");
  console.log("  3. Outer try/catch catches it");
  console.log("  4. Returns with outcome='error'");
  console.log("  5. Alert is NEVER created");
  console.log("  6. Watch stays in 'active' status");
}

await prisma.$disconnect();
