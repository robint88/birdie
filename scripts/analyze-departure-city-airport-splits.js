import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// Same mapping as checkWatches.js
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

async function analyzeDepartureSplits() {
  console.log("Analyzing DEPARTURE city vs airport code splits in RouteAverage...\n");

  // Get all unique routes from RouteAverage
  const routes = await prisma.routeAverage.findMany({
    select: {
      departureIata: true,
      destinationIata: true,
      tripType: true,
      lowestPricePence: true,
      averagePricePence: true,
      count: true,
    },
  });

  console.log(`Total route averages in database: ${routes.length}\n`);

  // Analyze by (destination, tripType) to find departure splits
  const destinationMap = new Map();

  for (const route of routes) {
    const key = `${route.destinationIata}|${route.tripType}`;
    if (!destinationMap.has(key)) {
      destinationMap.set(key, []);
    }
    destinationMap.get(key).push({
      departure: route.departureIata,
      lowestPrice: route.lowestPricePence,
      avgPrice: route.averagePricePence,
      count: route.count,
    });
  }

  // Find departures that appear as both city code AND airport code for the same destination+tripType
  const departureVariants = [];

  for (const [destKey, departures] of destinationMap.entries()) {
    // Group departures by whether they're city or airport codes
    for (const dep of departures) {
      const cityCode = AIRPORT_TO_CITY[dep.departure];
      if (cityCode && cityCode !== dep.departure) {
        // This departure is a specific airport that maps to a city code
        // Check if the city code also exists as a departure for this destination+tripType
        const cityDeparture = departures.find((d) => d.departure === cityCode);

        if (cityDeparture) {
          // Both exist! This is a split
          const [dest, tripType] = destKey.split("|");
          departureVariants.push({
            destination: dest,
            tripType,
            airport: dep.departure,
            city: cityCode,
            airportCount: dep.count,
            airportAvg: dep.avgPrice,
            cityCount: cityDeparture.count,
            cityAvg: cityDeparture.avgPrice,
            countDiff: Math.abs(dep.count - cityDeparture.count),
            priceDiff: Math.abs(dep.avgPrice - cityDeparture.avgPrice),
          });
        }
      }
    }
  }

  if (departureVariants.length === 0) {
    console.log("✅ No departure city/airport code splits found.\n");
  } else {
    console.log(`Found ${departureVariants.length} departure split(s):\n`);
    console.log(
      "CITY | AIRPORT | DESTINATION | Type    | City Avg | Airport Avg | Price Diff | City Sample | Airport Sample"
    );
    console.log("-".repeat(130));

    departureVariants.sort((a, b) => {
      // Sort by magnitude of difference (biggest splits first)
      return b.priceDiff + b.countDiff - (a.priceDiff + a.countDiff);
    });

    departureVariants.forEach((split) => {
      console.log(
        `${split.city.padEnd(4)} | ${split.airport.padEnd(7)} | ${split.destination.padEnd(11)} | ${split.tripType.padEnd(7)} | £${(
          split.cityAvg / 100
        )
          .toFixed(2)
          .padEnd(7)} | £${(split.airportAvg / 100)
          .toFixed(2)
          .padEnd(10)} | £${(split.priceDiff / 100)
          .toFixed(2)
          .padEnd(9)} | ${split.cityCount
          .toString()
          .padEnd(11)} | ${split.airportCount}`
      );
    });

    console.log("\n💡 These departures should be consolidated for more reliable route averages.\n");

    // Calculate total impact
    const totalRoutesAffected = departureVariants.length;
    const totalSamplesFragmented = departureVariants.reduce(
      (sum, s) => sum + s.cityCount + s.airportCount,
      0
    );
    const uniqueCityPairs = new Set(departureVariants.map((s) => s.city)).size;

    console.log(`Summary:`);
    console.log(
      `  Departure city/airport splits: ${totalRoutesAffected}`
    );
    console.log(`  Total samples affected: ${totalSamplesFragmented}`);
    console.log(
      `  Unique cities with splits: ${uniqueCityPairs}`
    );
  }

  await prisma.$disconnect();
}

analyzeDepartureSplits().catch((err) => {
  console.error("Analysis failed:", err);
  process.exit(1);
});
