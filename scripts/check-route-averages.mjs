#!/usr/bin/env node

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkRouteAverages() {
  try {
    const routes = await prisma.routeAverage.findMany({
      orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }, { tripType: "asc" }],
    });

    if (routes.length === 0) {
      console.log("No route averages recorded yet.");
      return;
    }

    console.log("\n=== Route Average Prices ===\n");
    console.log("Format: IATA → IATA (Trip Type) | Avg Price | Data Points\n");

    for (const route of routes) {
      const price = (route.averagePricePence / 100).toFixed(2);
      const tripTypeLabel = route.tripType === "return" ? "round-trip" : "one-way";
      console.log(
        `${route.departureIata} → ${route.destinationIata} (${tripTypeLabel.padEnd(10)}) | £${price.padStart(8)} | ${String(route.count).padStart(4)} checks`
      );
    }

    console.log(`\nTotal: ${routes.length} route${routes.length === 1 ? "" : "s"}`);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkRouteAverages();
