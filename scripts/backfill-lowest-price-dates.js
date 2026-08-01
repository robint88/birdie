import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

function extractDatesFromDetails(details) {
  if (!details || !details.slices || details.slices.length === 0) {
    return { departDate: null, returnDate: null };
  }

  // Outbound date from first slice's departingAt
  const departDate = details.slices[0]?.departingAt || null;

  // Return date from second slice's departingAt (for round trips)
  const returnDate = details.slices[1]?.departingAt || null;

  return { departDate, returnDate };
}

async function backfillLowestPriceDates() {
  console.log("Starting backfill of lowestPriceTravelDates...\n");

  const routeAverages = await prisma.routeAverage.findMany();
  console.log(`Found ${routeAverages.length} route averages to process\n`);

  let updated = 0;
  let skipped = 0;
  const examples = [];

  for (const route of routeAverages) {
    if (!route.lowestPricePence) {
      skipped++;
      continue;
    }

    // Find the PriceCheck that matches this route and lowest price
    const priceCheck = await prisma.priceCheck.findFirst({
      where: {
        pricePence: route.lowestPricePence,
        watch: {
          departureIata: route.departureIata,
          destinationIata: route.destinationIata,
        },
      },
    });

    if (!priceCheck) {
      skipped++;
      continue;
    }

    // Extract dates from the flight details
    const { departDate, returnDate } = extractDatesFromDetails(priceCheck.details);

    if (departDate) {
      await prisma.routeAverage.update({
        where: { id: route.id },
        data: {
          lowestPriceTravelDates: {
            startDate: departDate,
            endDate: returnDate || null,
          },
        },
      });
      updated++;

      examples.push({
        route: `${route.departureIata} → ${route.destinationIata}`,
        tripType: route.tripType,
        lowestPrice: (route.lowestPricePence / 100).toFixed(2),
        startDate: departDate,
        endDate: returnDate || "one-way",
      });
    } else {
      skipped++;
    }
  }

  console.log(`✅ Backfill complete!`);
  console.log(`   Updated: ${updated}`);
  console.log(`   Skipped: ${skipped}\n`);

  // Check for Seoul specifically
  console.log("Looking for Seoul routes specifically...");
  const seoulRoute = await prisma.routeAverage.findFirst({
    where: {
      destinationIata: "ICN", // Seoul Incheon
    },
  });

  if (seoulRoute) {
    console.log(`\n✈️  Seoul Route Found:`);
    console.log(`   Route: ${seoulRoute.departureIata} → ${seoulRoute.destinationIata}`);
    console.log(`   Trip Type: ${seoulRoute.tripType}`);
    console.log(`   Lowest Price: £${(seoulRoute.lowestPricePence / 100).toFixed(2)}`);
    if (seoulRoute.lowestPriceTravelDates) {
      console.log(`   Travel Dates: ${seoulRoute.lowestPriceTravelDates.startDate} to ${seoulRoute.lowestPriceTravelDates.endDate || "one-way"}`);
    } else {
      console.log(`   Travel Dates: NOT POPULATED`);
    }
  }

  console.log(`\n📊 Sample of updated routes (showing first 8):`);
  console.log(`${"-".repeat(95)}`);
  console.log(`Route            | Type      | Price  | Departure Date       | Return Date`);
  console.log(`${"-".repeat(95)}`);
  examples.slice(0, 8).forEach((ex) => {
    console.log(
      `${ex.route.padEnd(16)} | ${ex.tripType.padEnd(9)} | £${ex.lowestPrice.padEnd(6)} | ${(ex.startDate || "").padEnd(20)} | ${ex.endDate}`
    );
  });
  console.log(`${"-".repeat(95)}`);

  await prisma.$disconnect();
}

backfillLowestPriceDates().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
