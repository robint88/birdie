import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

const watch = await prisma.watch.findUnique({
  where: { id: watchId },
});

console.log("WATCH LIFECYCLE:");
console.log("================");
console.log(`Created: ${watch.createdAt}`);
console.log(`Current status: ${watch.status}`);
console.log(`Current lastCheckedAt: ${watch.lastCheckedAt}\n`);

// The bug: if status was set to "alerted" on Aug 20,
// then the watch would NOT appear in subsequent check runs

console.log("THE SMOKING GUN:");
console.log("================");
console.log("The watch query filters: status='active'");
console.log("When a price matches and alert is created, status is set to 'alerted'");
console.log("\nIF status changed to 'alerted' on Aug 20 when £586.54 was found:");
console.log("  • Aug 21-27 check runs: This watch would NOT be fetched (status != 'active')");
console.log("  • Therefore: No more checks would happen");
console.log("  • Therefore: No more alerts could be created\n");

console.log("BUT we found 13 checks between Aug 20-27");
console.log("This means EITHER:");
console.log("  A) Status never changed to 'alerted' (alert creation failed)");
console.log("  B) Status was reset back to 'active' somehow\n");

console.log(`Current status: ${watch.status} (should show which one happened)`);

if (watch.status === "active") {
  console.log("\n✓ Status is 'active', so theory A is correct:");
  console.log("  The alert creation must have FAILED on Aug 20");
  console.log("  Yet no error was logged or propagated");
  console.log("  This is why subsequent checks kept running");
  console.log("  But NO alerts were ever created");
}

await prisma.$disconnect();
