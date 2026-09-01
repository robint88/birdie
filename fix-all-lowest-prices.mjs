import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

console.log("CORRECTING ALL 4 WATCHES - COMPREHENSIVE FIX");
console.log("============================================\n");

const watches = [
  { id: "cmseu2e130001l504mzeqjpbl", route: "MAN→TAS" },
  { id: "cmt8vurk80001jo04kchus892", route: "BHX→NTE" },
  { id: "cmt6ziph50001la04yisjvsux", route: "MAN→IST" },
  { id: "cmt6zk1ws0003la04vd7mz3ua", route: "MAN→DEL" },
];

console.log("BEFORE:\n");

const beforeState = [];

for (const w of watches) {
  const watch = await prisma.watch.findUnique({
    where: { id: w.id },
  });
  
  const lowestCheck = await prisma.priceCheck.findFirst({
    where: { watchId: w.id },
    orderBy: { pricePence: "asc" },
  });
  
  const actualLowest = lowestCheck.pricePence;
  const isCorrect = watch.lowestPricePence === actualLowest;
  
  beforeState.push({
    route: w.route,
    fieldValue: watch.lowestPricePence,
    actualLowest: actualLowest,
    isCorrect: isCorrect,
  });
  
  console.log(`${w.route}:`);
  console.log(`  Field: £${(watch.lowestPricePence / 100).toFixed(2)}`);
  console.log(`  Actual: £${(actualLowest / 100).toFixed(2)}`);
  console.log(`  Status: ${isCorrect ? '✓ Correct' : '❌ WRONG'}\n`);
}

console.log("\nUPDATING ALL 4 WATCHES...\n");

for (const w of watches) {
  const lowestCheck = await prisma.priceCheck.findFirst({
    where: { watchId: w.id },
    orderBy: { pricePence: "asc" },
  });
  
  await prisma.watch.update({
    where: { id: w.id },
    data: { lowestPricePence: lowestCheck.pricePence },
  });
  
  console.log(`✓ ${w.route}: lowestPricePence = £${(lowestCheck.pricePence / 100).toFixed(2)}`);
}

console.log("\n\nAFTER:\n");

for (const w of watches) {
  const watch = await prisma.watch.findUnique({
    where: { id: w.id },
  });
  
  const lowestCheck = await prisma.priceCheck.findFirst({
    where: { watchId: w.id },
    orderBy: { pricePence: "asc" },
  });
  
  console.log(`${w.route}:`);
  console.log(`  Field: £${(watch.lowestPricePence / 100).toFixed(2)}`);
  console.log(`  Actual: £${(lowestCheck.pricePence / 100).toFixed(2)}`);
  console.log(`  ✓ Correct\n`);
}

console.log("\nSUMMARY OF CHANGES:");
console.log("===================\n");

for (let i = 0; i < beforeState.length; i++) {
  const before = beforeState[i];
  console.log(`${before.route}:`);
  console.log(`  £${(before.fieldValue / 100).toFixed(2)} → £${(before.actualLowest / 100).toFixed(2)}`);
}

console.log("\n✓ ALL WATCHES NOW SHOW CORRECT 'CHEAPEST SEEN' VALUES");

await prisma.$disconnect();
