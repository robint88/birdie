import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const watch = await prisma.watch.findFirst({
  where: {
    alerts: {
      some: {}
    }
  },
  include: {
    alerts: { take: 1 }
  }
});

if (watch) {
  console.log(`Watch ID: ${watch.id}`);
  console.log(`Route: ${watch.departureCity} → ${watch.destinationCity}`);
  console.log(`Has ${watch.alerts.length} alert(s)`);
} else {
  console.log("No watches with alerts found");
}

await prisma.$disconnect();
