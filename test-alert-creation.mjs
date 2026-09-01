import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

// Get the watch details
const watch = await prisma.watch.findUnique({
  where: { id: watchId },
});

console.log("ATTEMPTING TO CREATE AN ALERT (simulating Aug 20 check):");
console.log("========================================================\n");
console.log("Watch:", {
  id: watch.id,
  userId: watch.userId,
});

console.log("\nAttempting alert.create() with data that SHOULD have worked on Aug 20:");
console.log({
  watchId: watch.id,
  price: 58654,  // £586.54
  flightDate: new Date("2026-08-20T18:05:11Z"),
  rawResult: null,
});

try {
  const alert = await prisma.alert.create({
    data: {
      watchId: watch.id,
      price: 58654,
      flightDate: new Date("2026-08-20T18:05:11Z"),
      rawResult: null,
    },
  });
  
  console.log("\n✓ Alert created successfully!");
  console.log(`  Alert ID: ${alert.id}`);
  console.log(`  Price: £${(alert.price / 100).toFixed(2)}`);
  
  // Clean up this test alert
  await prisma.alert.delete({
    where: { id: alert.id },
  });
  console.log("  (Test alert deleted)\n");
  
} catch (err) {
  console.log("\n❌ ALERT CREATION FAILED!");
  console.log(`\nError code: ${err.code}`);
  console.log(`Error message: ${err.message}\n`);
  console.log("Full error:", err);
}

await prisma.$disconnect();
