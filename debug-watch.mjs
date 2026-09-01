import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function debugWatch() {
  console.log("=== DEBUGGING LIVE WATCH BUG ===\n");

  try {
    // Find the MAN -> TAK watch with £600 target
    const watch = await prisma.watch.findFirst({
      where: {
        departureIata: "MAN",
        destinationIata: "TAK",
        maxPrice: 60000, // £600 in pence
      },
      include: {
        user: true,
      },
    });

    if (!watch) {
      console.log("❌ Watch not found (MAN->TAK, target £600)");
      process.exit(1);
    }

    console.log("WATCH FOUND:");
    console.log(`  ID: ${watch.id}`);
    console.log(`  User: ${watch.user.email}`);
    console.log(`  Route: ${watch.departureIata} → ${watch.destinationIata}`);
    console.log(`  Max price (target): £${(watch.maxPrice / 100).toFixed(2)}`);
    console.log(`  Lowest price recorded: ${watch.lowestPricePence ? `£${(watch.lowestPricePence / 100).toFixed(2)}` : "null"}`);
    console.log(`  Status: ${watch.status}`);
    console.log(`  Last checked: ${watch.lastCheckedAt}\n`);

    // Get ALL price checks for this watch, ordered by date
    console.log("PRICE CHECK HISTORY:");
    console.log("-------------------");
    const priceChecks = await prisma.priceCheck.findMany({
      where: { watchId: watch.id },
      orderBy: { checkedAt: "asc" },
      take: 50, // Last 50 checks
    });

    console.log(`Total checks: ${priceChecks.length}\n`);

    // Find the lowest price and when it occurred
    let lowestCheck = null;
    let lowestPrice = Infinity;

    for (const check of priceChecks) {
      const below = check.pricePence <= watch.maxPrice ? "✓ MATCHES TARGET" : "✗ above target";
      console.log(
        `  ${check.checkedAt.toISOString()} - £${(check.pricePence / 100).toFixed(2)} ${below}`
      );

      if (check.pricePence < lowestPrice) {
        lowestPrice = check.pricePence;
        lowestCheck = check;
      }
    }

    console.log(`\nLowest price found: £${(lowestPrice / 100).toFixed(2)} on ${lowestCheck?.checkedAt || "unknown"}`);
    console.log(`Below target (£${(watch.maxPrice / 100).toFixed(2)})? ${lowestPrice <= watch.maxPrice ? "YES" : "NO"}`);

    // Now check: did an Alert get created for the checks that matched?
    console.log("\n\nALERT HISTORY:");
    console.log("--------------");
    const alerts = await prisma.alert.findMany({
      where: { watchId: watch.id },
      orderBy: { createdAt: "asc" },
    });

    if (alerts.length === 0) {
      console.log("❌ NO ALERTS CREATED");
    } else {
      console.log(`Total alerts: ${alerts.length}`);
      for (const alert of alerts) {
        console.log(`  ${alert.createdAt.toISOString()} - £${(alert.price / 100).toFixed(2)}`);
      }
    }

    // The critical question: was there a matching check with no alert?
    const matchingChecks = priceChecks.filter((pc) => pc.pricePence <= watch.maxPrice);
    console.log(`\n\nCRITICAL ANALYSIS:`);
    console.log(`-----------------`);
    console.log(`Checks that matched target (≤ £${(watch.maxPrice / 100).toFixed(2)}): ${matchingChecks.length}`);

    if (matchingChecks.length > 0 && alerts.length === 0) {
      console.log("🚨 BUG CONFIRMED: Found matching price checks but NO alerts were created!");
      console.log(`\nMatching checks with no alerts:`);
      for (const check of matchingChecks) {
        console.log(`  - £${(check.pricePence / 100).toFixed(2)} on ${check.checkedAt.toISOString()}`);
      }
    } else if (matchingChecks.length > alerts.length) {
      console.log("🚨 BUG POSSIBLE: More matching checks than alerts");
      console.log(`  Matching checks: ${matchingChecks.length}`);
      console.log(`  Alerts created: ${alerts.length}`);
    } else if (matchingChecks.length === 0) {
      console.log("✓ No bug: No checks matched target price");
    } else {
      console.log("✓ No bug: All matching checks have alerts");
    }

    // Check the lowestPricePence field - does it match reality?
    console.log(`\n\nLOWEST PRICE VERIFICATION:`);
    console.log(`------------------------`);
    console.log(`watch.lowestPricePence: ${watch.lowestPricePence ? `£${(watch.lowestPricePence / 100).toFixed(2)}` : "null"}`);
    console.log(`Actual lowest in DB: £${(lowestPrice / 100).toFixed(2)}`);

    if (watch.lowestPricePence !== lowestPrice) {
      console.log(`⚠ MISMATCH: lowestPricePence doesn't match actual lowest price`);
    } else {
      console.log(`✓ Correct: lowestPricePence matches actual lowest`);
    }

    // Check the lastResult field
    console.log(`\n\nLAST RESULT FIELD:`);
    console.log(`-----------------`);
    console.log(`watch.lastResult: ${JSON.stringify(watch.lastResult, null, 2)}`);

    if (priceChecks.length > 0) {
      const lastCheck = priceChecks[priceChecks.length - 1];
      console.log(`\nLatest check: £${(lastCheck.pricePence / 100).toFixed(2)} on ${lastCheck.checkedAt}`);
      if (watch.lastResult?.price !== lastCheck.pricePence) {
        console.log(
          `⚠ MISMATCH: lastResult.price (${watch.lastResult?.price}) != latest check (${lastCheck.pricePence})`
        );
      }
    }
  } catch (err) {
    console.error("❌ ERROR:", err.message);
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

debugWatch();
