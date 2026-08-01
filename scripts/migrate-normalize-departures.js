import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// Same mapping as in checkWatches.js
const AIRPORT_TO_CITY = {
  // Europe
  LHR: "LON",
  LGW: "LON",
  STN: "LON",
  LTN: "LON",
  LCY: "LON",
  CDG: "PAR",
  ORY: "PAR",
  BVA: "PAR",
  FCO: "ROM",
  CIA: "ROM",
  MXP: "MIL",
  LIN: "MIL",
  HHN: "FRA",
  TXL: "BER",
  BER: "BER",
  EIN: "AMS",
  SWO: "IST",
  PRG: "THL",

  // Asia
  ICN: "SEL",
  GMP: "SEL",
  NRT: "TYO",
  HND: "TYO",
  DMK: "BKK",
  PVG: "SHA",
  SHA: "SHA",

  // Americas
  JFK: "NYC",
  LGA: "NYC",
  EWR: "NYC",
  ORD: "CHI",
  MDW: "CHI",
  DFW: "DAL",
  DAL: "DAL",
  IAH: "HOU",
  HOU: "HOU",
  YYZ: "TOR",
  YTZ: "TOR",
  YVR: "VAC",
  GIG: "RIO",
  SDU: "RIO",
  GRU: "SAO",
  CGH: "SAO",
  EZE: "BUE",
  AEP: "BUE",
};

async function migrateNormalizeDepartures() {
  console.log("Starting migration to normalize departure codes...\n");

  // Get all route averages
  const allRoutes = await prisma.routeAverage.findMany();
  console.log(`Total route averages before migration: ${allRoutes.length}\n`);

  // Find all departure airport codes that need normalization
  const airportsToNormalize = [];

  for (const route of allRoutes) {
    const cityCode = AIRPORT_TO_CITY[route.departureIata];
    if (cityCode && cityCode !== route.departureIata) {
      // This is a specific airport that should be normalized to a city code
      airportsToNormalize.push({
        id: route.id,
        airport: route.departureIata,
        city: cityCode,
        destination: route.destinationIata,
        tripType: route.tripType,
        count: route.count,
        averagePrice: route.averagePricePence,
      });
    }
  }

  console.log(`Found ${airportsToNormalize.length} departure airport code(s) to normalize:\n`);

  let normalizedCount = 0;
  const details = [];

  // Normalize each airport departure to its city code
  for (const airport of airportsToNormalize) {
    console.log(
      `Normalizing ${airport.airport} → ${airport.city} (to ${airport.destination}, ${airport.tripType})`
    );
    console.log(`  Before: ${airport.count} samples @ £${(airport.averagePrice / 100).toFixed(2)}`);

    // Check if a city-code departure route already exists
    const existingCity = await prisma.routeAverage.findUnique({
      where: {
        departureIata_destinationIata_tripType: {
          departureIata: airport.city,
          destinationIata: airport.destination,
          tripType: airport.tripType,
        },
      },
    });

    if (existingCity) {
      // Merge: combine data from both
      const totalCount = airport.count + existingCity.count;
      const newAverage = Math.round(
        (airport.averagePrice * airport.count + existingCity.averagePricePence * existingCity.count) /
          totalCount
      );

      const newLowest = Math.min(
        airport.lowestPricePence || Infinity,
        existingCity.lowestPricePence || Infinity
      );

      console.log(`  Merging with existing city departure: ${existingCity.count} samples @ £${(existingCity.averagePricePence / 100).toFixed(2)}`);
      console.log(`  After merge: ${totalCount} samples @ £${(newAverage / 100).toFixed(2)}`);

      // Update city route
      await prisma.routeAverage.update({
        where: { id: existingCity.id },
        data: {
          averagePricePence: newAverage,
          lowestPricePence: newLowest,
          count: totalCount,
        },
      });

      // Delete airport route
      await prisma.routeAverage.delete({
        where: { id: airport.id },
      });

      details.push({
        city: airport.city,
        airport: airport.airport,
        destination: airport.destination,
        tripType: airport.tripType,
        beforeAirportCount: airport.count,
        beforeCityCount: existingCity.count,
        afterCount: totalCount,
        beforeAirportAvg: airport.averagePrice,
        beforeCityAvg: existingCity.averagePricePence,
        afterAvg: newAverage,
      });
    } else {
      // No city departure route yet, just rename the airport departure
      console.log(`  No existing city departure, renaming airport code → city code`);

      await prisma.routeAverage.update({
        where: { id: airport.id },
        data: {
          departureIata: airport.city,
        },
      });

      details.push({
        city: airport.city,
        airport: airport.airport,
        destination: airport.destination,
        tripType: airport.tripType,
        beforeAirportCount: airport.count,
        beforeCityCount: 0,
        afterCount: airport.count,
        beforeAirportAvg: airport.averagePrice,
        beforeCityAvg: 0,
        afterAvg: airport.averagePrice,
      });
    }

    console.log();
    normalizedCount++;
  }

  console.log(`✅ Migration complete!\n`);
  console.log(`Normalizations performed: ${normalizedCount}\n`);

  // Show before/after
  const afterRoutes = await prisma.routeAverage.findMany();
  console.log(`Route averages before migration: ${allRoutes.length}`);
  console.log(`Route averages after migration: ${afterRoutes.length}`);
  console.log(`Routes consolidated: ${allRoutes.length - afterRoutes.length}\n`);

  // Verify the specific LON → SEL consolidation
  console.log("Verifying consolidation...\n");
  const lonSel = await prisma.routeAverage.findUnique({
    where: {
      departureIata_destinationIata_tripType: {
        departureIata: "LON",
        destinationIata: "SEL",
        tripType: "return",
      },
    },
  });

  if (lonSel) {
    console.log("✅ Consolidated LON → SEL (round-trip):");
    console.log(`   Sample count: ${lonSel.count} (was 11 LON + 3 LHR)`);
    console.log(`   Average price: £${(lonSel.averagePricePence / 100).toFixed(2)}`);
    console.log(`   Lowest price recorded: £${(lonSel.lowestPricePence / 100).toFixed(2)}`);
  }

  if (details.length > 0) {
    console.log("\nConsolidation Summary:\n");
    console.log(
      "City | Airport | Destination | Type    | Before | After | Avg Before → After"
    );
    console.log("-".repeat(95));

    details.forEach((detail) => {
      if (detail.beforeCityCount > 0) {
        console.log(
          `${detail.city.padEnd(4)} | ${detail.airport.padEnd(7)} | ${detail.destination.padEnd(11)} | ${detail.tripType.padEnd(7)} | ${detail.beforeAirportCount}+${detail.beforeCityCount}`.padEnd(32) +
            `| ${detail.afterCount}`.padEnd(6) +
            `| £${(detail.beforeAirportAvg / 100).toFixed(2)}/£${(detail.beforeCityAvg / 100).toFixed(2)} → £${(detail.afterAvg / 100).toFixed(2)}`
        );
      } else {
        console.log(
          `${detail.city.padEnd(4)} | ${detail.airport.padEnd(7)} | ${detail.destination.padEnd(11)} | ${detail.tripType.padEnd(7)} | ${detail.beforeAirportCount} (renamed)`.padEnd(32) +
            `| ${detail.afterCount}`.padEnd(6) +
            `| £${(detail.beforeAirportAvg / 100).toFixed(2)} (unchanged)`
        );
      }
    });
  }

  await prisma.$disconnect();
}

migrateNormalizeDepartures().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
