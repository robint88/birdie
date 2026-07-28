#!/usr/bin/env node

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkHouseRoutes() {
  try {
    const houseRoutes = await prisma.watch.findMany({
      where: { isHouseRoute: true },
      orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }],
      include: {
        priceChecks: {
          orderBy: { checkedAt: "desc" },
          take: 1,
          select: { pricePence: true, checkedAt: true, details: true },
        },
      },
    });

    if (houseRoutes.length === 0) {
      console.log("No house routes found.");
      return;
    }

    console.log("\n=== House Routes Status ===\n");

    for (const route of houseRoutes) {
      const latestCheck = route.priceChecks[0];
      const price = latestCheck?.pricePence ?? route.lastResult?.price ?? null;
      const departingAt = latestCheck?.details?.slices?.[0]?.departingAt;

      const priceFmt = price ? `${(price / 100).toFixed(2)}` : "—";
      const dateFmt = departingAt ? new Date(departingAt).toISOString().split("T")[0] : "—";

      console.log(`${route.departureIata} → ${route.destinationIata}`);
      console.log(`  Route: ${route.departureCity} → ${route.destinationCity}`);
      console.log(`  Price: £${priceFmt}  |  Depart: ${dateFmt}`);
      console.log(
        `  Checked: ${latestCheck?.checkedAt ? new Date(latestCheck.checkedAt).toISOString() : "never"}`
      );
      console.log("");
    }

    console.log(`Total: ${houseRoutes.length} house route${houseRoutes.length === 1 ? "" : "s"}`);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkHouseRoutes();
