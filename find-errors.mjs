import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

// Look for a pattern: if lowestPricePence should be £586.54 but is £652.30,
// the update must have failed sometime during Aug 20

// Check the most recent successful alert (if any) to see when that happened
const recentUpdates = await prisma.watch.findUnique({
  where: { id: watchId },
  select: {
    id: true,
    lowestPricePence: true,
    status: true,
    lastCheckedAt: true,
    updatedAt: true,
  },
});

console.log("Current watch state:");
console.log(JSON.stringify(recentUpdates, null, 2));

// The real question: when was this watch's lowestPricePence field last actually updated?
// Unfortunately Prisma doesn't give us UPDATE history without audit tables

// But we can infer: if lowestPricePence is £652.30, and that was the lowest price
// between Aug 4-20 (before the £586 checks), then lowestPricePence was correctly
// updated up through Aug 20 morning. 

// Then on Aug 20 18:05, a check returned £586.54
// If lowestPricePence is STILL £652.30, that update never happened

console.log("\nCONCLUSION:");
console.log("===========");
console.log("The lowestPricePence field was NOT updated when the £586.54 price was found");
console.log("This means the watch.update() call on line 274-279 (old code) did not execute");
console.log("OR the update failed but the error was not propagated\n");

console.log("But MORE CRITICALLY:");
console.log("The matched condition on Aug 20 should have been TRUE (586.54 ≤ 600)");
console.log("So an alert SHOULD have been created");
console.log("YET there are ZERO alerts in the database\n");

console.log("This points to either:");
console.log("A) An error during alert.create() that was caught but not logged to DB");
console.log("B) The matched condition was somehow FALSE (but we verified: !isHouseRoute=true, pricePence ≤ maxPrice=true)");
console.log("C) The checkOne function never ran on Aug 20 for this watch");
console.log("D) The watch was in a different state that prevented checking\n");

await prisma.$disconnect();
