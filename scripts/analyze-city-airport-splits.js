import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

// Known city-to-airport mappings (these are commonly searchable city codes with their major airports)
const cityToAirports = {
  // Europe
  LON: ["LHR", "LGW", "STN", "LTN", "LCY"], // London
  PAR: ["CDG", "ORY", "BVA"], // Paris
  ROM: ["FCO", "CIA"], // Rome
  MIL: ["MXP", "LIN"], // Milan
  FRA: ["FRA", "HHN"], // Frankfurt
  BER: ["BER", "TXL"], // Berlin
  AMS: ["AMS", "EIN"], // Amsterdam
  VIE: ["VIE", "SWO"], // Vienna
  MAD: ["MAD", "SVQ"], // Madrid
  IFS: ["IBZ", "PMI"], // Balearic Islands
  ZAG: ["ZAG"], // Zagreb
  IST: ["IST", "SAW"], // Istanbul
  THL: ["PRG"], // Prague
  BUD: ["BUD"], // Budapest
  WAW: ["WAW"], // Warsaw
  ATH: ["ATH"], // Athens
  ZRH: ["ZRH"], // Zurich
  GVA: ["GVA"], // Geneva
  LIS: ["LIS"], // Lisbon
  BCN: ["BCN"], // Barcelona
  MAD: ["MAD"], // Madrid
  SVX: ["SVX"], // Seville
  AGP: ["AGP"], // Málaga

  // Asia
  SEL: ["ICN", "GMP"], // Seoul
  TYO: ["NRT", "HND"], // Tokyo
  BKK: ["BKK", "DMK"], // Bangkok
  HKG: ["HKG"], // Hong Kong
  SHA: ["PVG", "SHA"], // Shanghai
  PEK: ["PEK"], // Beijing
  MNL: ["MNL"], // Manila
  SIN: ["SIN"], // Singapore
  KUL: ["KUL"], // Kuala Lumpur
  SYD: ["SYD"], // Sydney
  MEL: ["MEL"], // Melbourne
  BNE: ["BNE"], // Brisbane

  // Americas
  NYC: ["JFK", "LGA", "EWR"], // New York
  LAX: ["LAX"], // Los Angeles
  CHI: ["ORD", "MDW"], // Chicago
  SFO: ["SFO"], // San Francisco
  DEN: ["DEN"], // Denver
  DAL: ["DFW", "DAL"], // Dallas
  HOU: ["IAH", "HOU"], // Houston
  TOR: ["YYZ", "YTZ"], // Toronto
  VAC: ["YVR"], // Vancouver
  MEX: ["MEX"], // Mexico City
  MEX: ["MEX"], // Mexico City
  SAO: ["GIG", "SDU"], // Rio de Janeiro
  SAO: ["GRU", "CGH"], // São Paulo
  BUE: ["EZE", "AEP"], // Buenos Aires
};

async function analyzeFlights() {
  console.log("Analyzing city vs airport code splits in RouteAverage...\n");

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

  // Analyze by destination
  const destinationMap = new Map();

  for (const route of routes) {
    const dest = route.destinationIata;
    if (!destinationMap.has(dest)) {
      destinationMap.set(dest, []);
    }
    destinationMap.get(dest).push({
      departure: route.departureIata,
      tripType: route.tripType,
      lowestPrice: route.lowestPricePence,
      avgPrice: route.averagePricePence,
      count: route.count,
    });
  }

  // Find destinations that appear as both city code AND airport code
  const splits = [];

  for (const [destCode, routes] of destinationMap.entries()) {
    // Check if this destination has a city code equivalent
    for (const [cityCode, airports] of Object.entries(cityToAirports)) {
      if (airports.includes(destCode) && destCode !== cityCode) {
        // This airport code belongs to a city code
        // Check if the city code also has its own route averages
        if (destinationMap.has(cityCode)) {
          const cityRoutes = destinationMap.get(cityCode);

          // Get matching routes (same departure + tripType)
          for (const airportRoute of routes) {
            for (const cityRoute of cityRoutes) {
              if (
                airportRoute.departure === cityRoute.departure &&
                airportRoute.tripType === cityRoute.tripType
              ) {
                splits.push({
                  city: cityCode,
                  airport: destCode,
                  departure: airportRoute.departure,
                  tripType: airportRoute.tripType,
                  airportCount: airportRoute.count,
                  airportAvg: airportRoute.avgPrice,
                  cityCount: cityRoute.count,
                  cityAvg: cityRoute.avgPrice,
                  countDiff: Math.abs(airportRoute.count - cityRoute.count),
                  priceDiff: Math.abs(airportRoute.avgPrice - cityRoute.avgPrice),
                });
              }
            }
          }
        }
      }
    }
  }

  if (splits.length === 0) {
    console.log("✅ No city/airport code splits found (mapping may be incomplete)\n");
    console.log("Let's try a different approach - check for pattern matches...\n");

    // Alternative: look for codes that are 3-letter airport codes appearing as both departure and destination
    const codeFrequency = new Map();
    for (const route of routes) {
      const codes = [route.departureIata, route.destinationIata];
      for (const code of codes) {
        codeFrequency.set(code, (codeFrequency.get(code) || 0) + 1);
      }
    }

    // Find potential city/airport pairs by common naming patterns
    const potentialSplits = [];
    for (const [code1, count1] of codeFrequency.entries()) {
      // Check if there's a variant of this code
      for (const [cityCode, airports] of Object.entries(cityToAirports)) {
        if (airports.includes(code1)) {
          const cityCount = codeFrequency.get(cityCode);
          if (cityCount) {
            potentialSplits.push({
              city: cityCode,
              airport: code1,
              cityFreq: cityCount,
              airportFreq: count1,
              totalRoutes: cityCount + count1,
            });
          }
        }
      }
    }

    if (potentialSplits.length > 0) {
      console.log(`Found ${potentialSplits.length} potential city/airport code splits:\n`);
      console.log(
        "CITY | AIRPORT | City Routes | Airport Routes | Combined | Data Fragmentation"
      );
      console.log("-".repeat(85));

      potentialSplits.sort((a, b) => b.totalRoutes - a.totalRoutes);

      potentialSplits.slice(0, 15).forEach((split) => {
        const fragmentation = (
          ((split.cityFreq + split.airportFreq) / split.totalRoutes) *
          100
        ).toFixed(0);
        console.log(
          `${split.city.padEnd(4)} | ${split.airport.padEnd(7)} | ${split.cityFreq
            .toString()
            .padEnd(11)} | ${split.airportFreq
            .toString()
            .padEnd(14)} | ${split.totalRoutes
            .toString()
            .padEnd(8)} | ${fragmentation}%`
        );
      });

      console.log(
        "\n💡 This shows how many route averages could be consolidated if city/airport\n   codes were normalized to use the parent city code.\n"
      );

      // Calculate total impact
      const totalPotentialFragmentation = potentialSplits.reduce(
        (sum, s) => sum + s.totalRoutes,
        0
      );
      const uniqueDestinations = new Set(
        potentialSplits.map((s) => s.city)
      ).size;

      console.log(`Summary:`);
      console.log(
        `  Destinations with city/airport splits: ${uniqueDestinations}`
      );
      console.log(
        `  Total route variants affected: ${totalPotentialFragmentation}`
      );
      console.log(
        `  Potential consolidation: ${potentialSplits.length} separate tracking paths → ${uniqueDestinations} unified cities`
      );
    }
  } else {
    console.log(`Found ${splits.length} confirmed city/airport splits:\n`);
    console.log(
      "CITY | AIRPORT | DEPARTURE | Airport Avg Price | City Avg Price | Price Diff | Airport Sample | City Sample"
    );
    console.log("-".repeat(120));

    splits.sort((a, b) => b.countDiff + b.priceDiff);

    splits.slice(0, 20).forEach((split) => {
      console.log(
        `${split.city.padEnd(4)} | ${split.airport.padEnd(7)} | ${split.departure.padEnd(9)} | £${(
          split.airportAvg / 100
        )
          .toFixed(2)
          .padEnd(16)} | £${(split.cityAvg / 100)
          .toFixed(2)
          .padEnd(13)} | £${(split.priceDiff / 100)
          .toFixed(2)
          .padEnd(9)} | ${split.airportCount
          .toString()
          .padEnd(14)} | ${split.cityCount}`
      );
    });
  }

  await prisma.$disconnect();
}

analyzeFlights().catch((err) => {
  console.error("Analysis failed:", err);
  process.exit(1);
});
