#!/usr/bin/env node

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function backfillLowestPrices() {
  try {
    console.log("Backfilling lowest prices from price history...\n");

    // Get all route averages
    const routes = await prisma.routeAverage.findMany();
    console.log(`Processing ${routes.length} routes...\n`);

    let updated = 0;
    let skipped = 0;

    for (const route of routes) {
      // Find the minimum price for this route from all PriceChecks
      const watches = await prisma.watch.findMany({
        where: {
          departureIata: route.departureIata,
          destinationIata: route.destinationIata,
          tripDurationDays: route.tripType === "return" ? { not: null } : null,
        },
        select: { id: true },
      });

      if (watches.length === 0) {
        skipped++;
        continue;
      }

      const watchIds = watches.map((w) => w.id);
      const lowestPrice = await prisma.priceCheck.findFirst({
        where: { watchId: { in: watchIds } },
        orderBy: { pricePence: "asc" },
        select: { pricePence: true },
      });

      if (lowestPrice) {
        await prisma.routeAverage.update({
          where: { id: route.id },
          data: { lowestPricePence: lowestPrice.pricePence },
        });
        updated++;
        const price = (lowestPrice.pricePence / 100).toFixed(2);
        console.log(
          `${route.departureIata} → ${route.destinationIata} (${route.tripType}): £${price}`
        );
      } else {
        skipped++;
      }
    }

    console.log(`\nDone. Updated: ${updated}, Skipped (no history): ${skipped}`);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

backfillLowestPrices();
