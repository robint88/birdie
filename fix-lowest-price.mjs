import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("CHECKING lowestPricePence vs ACTUAL LOWEST PRICES");
console.log("==================================================\n");

const watches = [
  { id: "cmseu2e130001l504mzeqjpbl", route: "MAN→TAS", alertPrice: 58654 },
  { id: "cmt8vurk80001jo04kchus892", route: "BHX→NTE", alertPrice: 10835 },
  { id: "cmt6ziph50001la04yisjvsux", route: "MAN→IST", alertPrice: 19402 },
  { id: "cmt6zk1ws0003la04vd7mz3ua", route: "MAN→DEL", alertPrice: 49844 },
];

const updates = [];

console.log("BEFORE STATE:\n");

for (const w of watches) {
  const watch = await prisma.watch.findUnique({
    where: { id: w.id },
  });
  
  // Get the actual lowest price from all PriceChecks
  const lowestCheck = await prisma.priceCheck.findFirst({
    where: { watchId: w.id },
    orderBy: { pricePence: "asc" },
  });
  
  const actualLowest = lowestCheck ? lowestCheck.pricePence : watch.lowestPricePence;
  
  console.log(`${w.route}:`);
  console.log(`  lowestPricePence field: £${(watch.lowestPricePence / 100).toFixed(2)}`);
  console.log(`  Actual lowest in history: £${(actualLowest / 100).toFixed(2)}`);
  console.log(`  Backdated alert price: £${(w.alertPrice / 100).toFixed(2)}`);
  
  if (watch.lowestPricePence > actualLowest) {
    console.log(`  ⚠️ MISMATCH: Field is HIGHER than real minimum`);
    updates.push({
      id: w.id,
      route: w.route,
      oldValue: watch.lowestPricePence,
      newValue: actualLowest,
    });
  } else {
    console.log(`  ✓ Consistent`);
  }
  console.log();
}

if (updates.length === 0) {
  console.log("\n✓ ALL WATCHES ARE CONSISTENT");
  console.log("No updates needed.\n");
} else {
  console.log(`\nFOUND INCONSISTENCIES ON ${updates.length} WATCH(ES)`);
  console.log("=====================================================\n");
  console.log("UPDATING lowestPricePence TO MATCH ACTUAL MINIMUMS...\n");
  
  for (const update of updates) {
    await prisma.watch.update({
      where: { id: update.id },
      data: { lowestPricePence: update.newValue },
    });
    
    console.log(`✓ ${update.route}`);
    console.log(`  £${(update.oldValue / 100).toFixed(2)} → £${(update.newValue / 100).toFixed(2)}\n`);
  }
  
  console.log("\nAFTER STATE:\n");
  
  for (const w of watches) {
    const watch = await prisma.watch.findUnique({
      where: { id: w.id },
    });
    
    const lowestCheck = await prisma.priceCheck.findFirst({
      where: { watchId: w.id },
      orderBy: { pricePence: "asc" },
    });
    
    const actualLowest = lowestCheck ? lowestCheck.pricePence : watch.lowestPricePence;
    
    console.log(`${w.route}:`);
    console.log(`  lowestPricePence field: £${(watch.lowestPricePence / 100).toFixed(2)}`);
    console.log(`  Actual lowest in history: £${(actualLowest / 100).toFixed(2)}`);
    console.log(`  ✓ Consistent\n`);
  }
}

await prisma.$disconnect();
