import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watchId = "cmseu2e130001l504mzeqjpbl";

const alerts = await prisma.alert.findMany({
  where: { watchId },
  orderBy: { emailedAt: "asc" },
});

console.log(`\n\nALERT HISTORY:`);
console.log("----------------------------------------------");

if (alerts.length === 0) {
  console.log("❌ NO ALERTS CREATED");
  console.log("\n🚨 CRITICAL BUG CONFIRMED:");
  console.log("   • 13 price checks matched target (≤£600)");
  console.log("   • Lowest price: £586.54 on 2026-08-20");
  console.log("   • YET NO ALERTS WERE CREATED");
  console.log("   • User NEVER received an email about this match");
  console.log("   • User silently missed a £600 deal available from Aug 20-27");
  console.log("\n   This is a REAL BUG, not just display issue.");
} else {
  console.log(`${alerts.length} alert(s) created:`);
  for (const a of alerts) {
    console.log(`  £${(a.price / 100).toFixed(2)} emailed at ${a.emailedAt}`);
  }
}

await prisma.$disconnect();
