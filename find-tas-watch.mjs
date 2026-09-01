import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("Searching for MAN->TAS watches with target around £600...\n");

// Find all MAN->TAS watches in the £500-£700 range
const watches = await prisma.watch.findMany({
  where: {
    departureIata: "MAN",
    destinationIata: "TAS",
    maxPrice: { gte: 50000, lte: 70000 }, // £500-£700
  },
  include: { user: true },
});

console.log(`Found ${watches.length} MAN->TAS watches in price range:\n`);
for (const w of watches) {
  console.log(`Watch ID: ${w.id}`);
  console.log(`  User: ${w.user.email}`);
  console.log(`  Target: £${(w.maxPrice/100).toFixed(2)}`);
  console.log(`  Lowest seen: ${w.lowestPricePence ? `£${(w.lowestPricePence/100).toFixed(2)}` : 'null'}`);
  console.log(`  Status: ${w.status}`);
  console.log(`  Departure: ${w.departureDate}, return: ${w.returnDate}`);
  console.log();
}

// Also search for the offer ID in the price history
console.log("\nSearching for offer ID 'off_0000B9YN6Xg4M4rA3a9ULG' in database...\n");

const checksWithOffer = await prisma.priceCheck.findMany({
  where: {
    details: {
      path: ["offerId"],
      equals: "off_0000B9YN6Xg4M4rA3a9ULG",
    },
  },
  include: { watch: { include: { user: true } } },
});

if (checksWithOffer.length > 0) {
  console.log(`Found ${checksWithOffer.length} price check(s) with that offer ID:\n`);
  for (const check of checksWithOffer) {
    console.log(`Watch ID: ${check.watch.id}`);
    console.log(`  User: ${check.watch.user.email}`);
    console.log(`  Route: ${check.watch.departureIata}->${check.watch.destinationIata}`);
    console.log(`  Check date: ${check.checkedAt}`);
    console.log(`  Price: £${(check.pricePence/100).toFixed(2)}`);
    console.log(`  Target: £${(check.watch.maxPrice/100).toFixed(2)}`);
    console.log();
  }
} else {
  console.log("Offer ID not found in database.");
}

await prisma.$disconnect();
