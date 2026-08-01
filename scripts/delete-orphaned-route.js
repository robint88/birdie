import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function deleteOrphaned() {
  const route = await prisma.routeAverage.findUnique({
    where: {
      departureIata_destinationIata_tripType: {
        departureIata: "LON",
        destinationIata: "ROM",
        tripType: "one-way",
      }
    }
  });

  if (!route) {
    console.log("Route not found");
    await prisma.$disconnect();
    return;
  }

  console.log("Deleting orphaned route:");
  console.log(`  ${route.departureIata}→${route.destinationIata} (${route.tripType})`);
  console.log(`  Avg: £${(route.averagePricePence / 100).toFixed(2)}, Lowest: £${(route.lowestPricePence / 100).toFixed(2)}, Count: ${route.count}`);

  await prisma.routeAverage.delete({
    where: {
      departureIata_destinationIata_tripType: {
        departureIata: "LON",
        destinationIata: "ROM",
        tripType: "one-way",
      }
    }
  });

  console.log("✓ Deleted successfully");
  await prisma.$disconnect();
}

deleteOrphaned().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
