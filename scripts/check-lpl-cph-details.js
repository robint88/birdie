import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function showLplCphDetails() {
  const priceChecks = await prisma.priceCheck.findMany({
    where: {
      watch: {
        departureIata: "LPL",
        destinationIata: "CPH",
      }
    },
    include: {
      watch: true,
    },
    orderBy: { pricePence: 'asc' },
    take: 5,
  });

  if (priceChecks.length === 0) {
    console.log("No price checks found for LPL→CPH");
    await prisma.$disconnect();
    return;
  }

  console.log(`=== LPL→CPH Price Checks (showing ${priceChecks.length}) ===\n`);

  priceChecks.forEach((check, idx) => {
    console.log(`Check ${idx + 1}:`);
    console.log(`  Price: £${(check.pricePence / 100).toFixed(2)}`);
    console.log(`  Trip Type: ${check.watch.tripDurationDays ? 'round-trip' : 'one-way'}`);
    console.log(`  Outbound Date: ${check.watch.departureDate.toISOString().split('T')[0]}`);
    console.log(`  Checked: ${check.checkedAt.toISOString()}`);
    
    if (check.details) {
      console.log(`  Flight Details:`);
      const details = typeof check.details === 'string' ? JSON.parse(check.details) : check.details;
      
      if (details.airline) console.log(`    Airline: ${details.airline}`);
      if (details.cabin) console.log(`    Cabin: ${details.cabin}`);
      if (details.stops) console.log(`    Stops: ${details.stops}`);
      if (details.duration) console.log(`    Duration: ${details.duration}`);
      
      if (details.outbound) {
        console.log(`    Outbound:`);
        if (details.outbound.departure) console.log(`      Departure: ${details.outbound.departure}`);
        if (details.outbound.arrival) console.log(`      Arrival: ${details.outbound.arrival}`);
        if (details.outbound.stops) console.log(`      Stops: ${details.outbound.stops}`);
        if (details.outbound.duration) console.log(`      Duration: ${details.outbound.duration}`);
      }
      if (details.return) {
        console.log(`    Return:`);
        if (details.return.departure) console.log(`      Departure: ${details.return.departure}`);
        if (details.return.arrival) console.log(`      Arrival: ${details.return.arrival}`);
        if (details.return.stops) console.log(`      Stops: ${details.return.stops}`);
        if (details.return.duration) console.log(`      Duration: ${details.return.duration}`);
      }

      // Show raw JSON if present
      console.log(`    Raw JSON:`, JSON.stringify(details, null, 2));
    } else {
      console.log(`  Flight Details: (none stored)`);
    }
    console.log();
  });

  // Also show summary
  console.log(`=== Summary ===`);
  const allChecks = await prisma.priceCheck.findMany({
    where: {
      watch: {
        departureIata: "LPL",
        destinationIata: "CPH",
      }
    },
  });
  console.log(`Total price checks: ${allChecks.length}`);
  console.log(`Price range: £${Math.min(...allChecks.map(c => c.pricePence)) / 100} - £${Math.max(...allChecks.map(c => c.pricePence)) / 100}`);
  console.log(`Average: £${(allChecks.reduce((sum, c) => sum + c.pricePence, 0) / allChecks.length / 100).toFixed(2)}`);

  // Count by trip type from watches
  const watches = await prisma.watch.findMany({
    where: {
      departureIata: "LPL",
      destinationIata: "CPH",
    },
  });
  console.log(`\nWatches for this route: ${watches.length}`);
  watches.forEach(w => {
    console.log(`  ${w.id}: ${w.tripDurationDays ? 'round-trip' : 'one-way'}, max £${(w.maxPrice / 100).toFixed(2)}`);
  });

  await prisma.$disconnect();
}

showLplCphDetails().catch(err => {
  console.error("Error:", err);
  process.exit(1);
});
