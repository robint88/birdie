import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const watches = await prisma.watch.findMany({
  where: {
    departureIata: "MAN",
    destinationIata: "TAK",
  },
  include: { user: true },
});

console.log(`Found ${watches.length} MAN->TAK watches:\n`);
for (const w of watches) {
  console.log(`- User: ${w.user.email}`);
  console.log(`  Target: £${(w.maxPrice/100).toFixed(2)}, Lowest: ${w.lowestPricePence ? `£${(w.lowestPricePence/100).toFixed(2)}` : 'null'}`);
  console.log(`  Status: ${w.status}, ID: ${w.id}\n`);
}

await prisma.$disconnect();
