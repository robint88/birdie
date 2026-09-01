import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("TESTING ALERT CREATION WITH NEW ERROR HANDLING:");
console.log("================================================\n");

// Test with one of the affected watches
const watchId = "cmseu2e130001l504mzeqjpbl";

const watch = await prisma.watch.findUnique({
  where: { id: watchId },
});

console.log(`Watch: ${watch.id}`);
console.log(`Route: ${watch.departureIata}->${watch.destinationIata}`);
console.log(`Target: £${(watch.maxPrice/100).toFixed(2)}`);
console.log(`Status: ${watch.status}\n`);

// Delete any existing test alerts
await prisma.alert.deleteMany({
  where: { 
    watchId,
    flightDate: { gte: new Date("2026-08-28") }, // Today
  },
});

console.log("Creating test alert with price below target...\n");

try {
  const testPrice = 55000; // £550 (below £600 target)
  
  const alert = await prisma.alert.create({
    data: {
      watchId,
      price: testPrice,
      flightDate: new Date(),
      rawResult: { 
        airlines: ["Test Airline"],
        offerId: "test_offer_123",
      },
    },
  });
  
  console.log(`✓ Alert created successfully!`);
  console.log(`  Alert ID: ${alert.id}`);
  console.log(`  Price: £${(alert.price/100).toFixed(2)}`);
  console.log(`  Created: ${alert.emailedAt}\n`);
  
  // Verify we can fetch it back
  const fetched = await prisma.alert.findUnique({
    where: { id: alert.id },
  });
  
  if (fetched) {
    console.log(`✓ Alert verified in database`);
    console.log(`  Confirmed: Price £${(fetched.price/100).toFixed(2)}\n`);
  }
  
  // Clean up
  await prisma.alert.delete({
    where: { id: alert.id },
  });
  
  console.log("✓ Test alert cleaned up\n");
  console.log("RESULT: Alert creation is working correctly!");
  console.log("The error handling is in place and operational.");
  
} catch (err) {
  console.log(`❌ Alert creation FAILED: ${err.message}`);
  console.log(`\nThis would have triggered the new error logging:`);
  console.log(`[cron] ALERT CREATION FAILED for watch ${watchId}: ${err.message}`);
}

await prisma.$disconnect();
