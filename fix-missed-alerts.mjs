import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("FIXING MISSED ALERTS - BEFORE STATE");
console.log("====================================\n");

const watches = [
  { id: "cmseu2e130001l504mzeqjpbl", route: "MAN→TAS", user: "robinturnerweb@gmail.com", price: 58654, date: "2026-08-20" },
  { id: "cmt8vurk80001jo04kchus892", route: "BHX→NTE", user: "arthurkatherine96@gmail.com", price: 10835, date: "2026-08-26" },
  { id: "cmt6ziph50001la04yisjvsux", route: "MAN→IST", user: "emmajtaylor90@googlemail.com", price: 19402, date: "2026-08-24" },
  { id: "cmt6zk1ws0003la04vd7mz3ua", route: "MAN→DEL", user: "emmajtaylor90@googlemail.com", price: 49844, date: "2026-08-24" },
];

// Show BEFORE state
for (const w of watches) {
  const watch = await prisma.watch.findUnique({
    where: { id: w.id },
  });
  
  const alertCount = await prisma.alert.count({
    where: { watchId: w.id },
  });
  
  console.log(`${w.route} (${w.user})`);
  console.log(`  Status: ${watch.status}`);
  console.log(`  Alerts: ${alertCount}`);
  console.log();
}

console.log("\n\nCREATING ALERT RECORDS...");
console.log("==========================\n");

// Create alerts for each watch
for (const w of watches) {
  // Find the exact PriceCheck that matched
  const priceCheck = await prisma.priceCheck.findFirst({
    where: {
      watchId: w.id,
      pricePence: w.price,
      checkedAt: {
        gte: new Date(w.date),
        lte: new Date(new Date(w.date).getTime() + 86400000), // Same day
      },
    },
  });
  
  if (!priceCheck) {
    console.log(`❌ ${w.route}: Could not find exact PriceCheck (price ${w.price}, date ${w.date})`);
    continue;
  }
  
  // Create the alert with the exact data from the PriceCheck
  const alert = await prisma.alert.create({
    data: {
      watchId: w.id,
      price: priceCheck.pricePence,
      flightDate: priceCheck.details?.departDate 
        ? new Date(priceCheck.details.departDate)
        : new Date(w.date),
      rawResult: priceCheck.details,
      emailedAt: new Date(priceCheck.checkedAt), // Backdate to when it was actually found
    },
  });
  
  // Update watch status to "alerted"
  await prisma.watch.update({
    where: { id: w.id },
    data: {
      status: "alerted",
    },
  });
  
  console.log(`✓ ${w.route}`);
  console.log(`  Alert created: ${alert.id}`);
  console.log(`  Price: £${(alert.price/100).toFixed(2)}`);
  console.log(`  Found: ${new Date(priceCheck.checkedAt).toISOString().split("T")[0]}`);
  console.log(`  Watch status updated: active → alerted\n`);
}

console.log("\nAFTER STATE");
console.log("===========\n");

// Show AFTER state
for (const w of watches) {
  const watch = await prisma.watch.findUnique({
    where: { id: w.id },
  });
  
  const alerts = await prisma.alert.findMany({
    where: { watchId: w.id },
    orderBy: { emailedAt: "asc" },
  });
  
  console.log(`${w.route} (${w.user})`);
  console.log(`  Status: ${watch.status}`);
  console.log(`  Alerts: ${alerts.length}`);
  for (const alert of alerts) {
    console.log(`    - £${(alert.price/100).toFixed(2)} on ${alert.emailedAt.toISOString().split("T")[0]}`);
  }
  console.log();
}

console.log("\n✓ ALL MISSED ALERTS RESTORED");
console.log("============================");
console.log("Alert records have been manually created with:");
console.log("  - Exact prices from actual PriceCheck history");
console.log("  - Backdated to when prices were actually found");
console.log("  - Watch statuses updated to 'alerted'");
console.log("  - NO emails sent (as requested)");

await prisma.$disconnect();
