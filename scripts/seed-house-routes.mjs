// Seed the "house route" watches — internal one-way routes owned by a synthetic
// system user, used to build price history / content. Idempotent: each watch has
// a deterministic id (house-<FROM>-<TO>), so re-running upserts rather than
// duplicating. Run after `npm run db:push` (needs the isHouseRoute column):
//
//   node --env-file=.env scripts/seed-house-routes.mjs
//
// House routes are log-only (never alert/email), search a rolling window, and
// never expire — see checkWatches.js / expiry.js / src/lib/houseRoutes.js.

import { PrismaClient } from "@prisma/client";
import { HOUSE_SYSTEM_CLERK_ID } from "../src/lib/houseRoutes.js";

const prisma = new PrismaClient();

// Departure airports/cities, each mapped to its list of [destCity, destIata].
const FROM = {
  MAN: "Manchester",
  LHR: "Heathrow",
  LPL: "Liverpool",
  LGW: "Gatwick",
  EDI: "Edinburgh",
  BHX: "Birmingham",
};

const ROUTES = [
  ["MAN", "Barcelona", "BCN"], ["MAN", "Rome", "ROM"], ["MAN", "Amsterdam", "AMS"],
  ["MAN", "Lisbon", "LIS"], ["MAN", "Málaga", "AGP"], ["MAN", "Paris", "PAR"],
  ["MAN", "Istanbul", "IST"], ["MAN", "Split", "SPU"], ["MAN", "New York", "NYC"],
  ["MAN", "Bangkok", "BKK"], ["MAN", "Dubai", "DXB"], ["MAN", "Seoul", "ICN"],
  ["MAN", "Tokyo", "TYO"], ["MAN", "Sydney", "SYD"],

  ["LHR", "Barcelona", "BCN"], ["LHR", "Rome", "ROM"], ["LHR", "Amsterdam", "AMS"],
  ["LHR", "Lisbon", "LIS"], ["LHR", "Tokyo", "TYO"], ["LHR", "Seoul", "ICN"],
  ["LHR", "Sydney", "SYD"], ["LHR", "Auckland", "AKL"],

  ["LPL", "Barcelona", "BCN"], ["LPL", "Rome", "ROM"], ["LPL", "Amsterdam", "AMS"],
  ["LPL", "Istanbul", "IST"],

  ["LGW", "Barcelona", "BCN"], ["LGW", "Rome", "ROM"], ["LGW", "Amsterdam", "AMS"],
  ["LGW", "Istanbul", "IST"],

  ["EDI", "Barcelona", "BCN"], ["EDI", "Rome", "ROM"], ["EDI", "Amsterdam", "AMS"],
  ["EDI", "Istanbul", "IST"],

  ["BHX", "Barcelona", "BCN"], ["BHX", "Rome", "ROM"], ["BHX", "Amsterdam", "AMS"],
  ["BHX", "Istanbul", "IST"],
];

// House routes never alert (checkWatches sets matched=false for them), so this
// is just a sentinel — kept high for clarity.
const HOUSE_MAX_PENCE = 100_000_000; // £1,000,000

async function main() {
  console.log(`Seeding ${ROUTES.length} house routes...\n`);

  const sys = await prisma.user.upsert({
    where: { clerkId: HOUSE_SYSTEM_CLERK_ID },
    update: {},
    create: { clerkId: HOUSE_SYSTEM_CLERK_ID, email: "house-routes@birdie.internal" },
  });
  console.log(`System user: ${sys.id} (${HOUSE_SYSTEM_CLERK_ID})\n`);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  let created = 0, updated = 0;
  for (const [fromIata, destCity, destIata] of ROUTES) {
    const id = `house-${fromIata}-${destIata}`;
    const existing = await prisma.watch.findUnique({ where: { id }, select: { id: true } });

    await prisma.watch.upsert({
      where: { id },
      // Keep re-runs idempotent: ensure the flags are right, don't disturb history.
      update: { isHouseRoute: true, status: "active", userId: sys.id },
      create: {
        id,
        userId: sys.id,
        departureCity: FROM[fromIata],
        departureIata: fromIata,
        destinationCity: destCity,
        destinationIata: destIata,
        departureDate: today, // ignored for house routes (rolling window), but required
        flexDays: 3,
        tripDurationDays: null, // one-way
        durationFlexDays: 2,
        maxPrice: HOUSE_MAX_PENCE,
        currency: "GBP",
        status: "active",
        isHouseRoute: true,
      },
    });

    existing ? updated++ : created++;
    console.log(`  ${existing ? "updated" : "created"}  ${fromIata} → ${destIata}  (${FROM[fromIata]} → ${destCity})`);
  }

  const total = await prisma.watch.count({ where: { isHouseRoute: true } });
  console.log(`\nDone. ${created} created, ${updated} updated. Total house routes now: ${total}.`);
}

main()
  .catch((e) => {
    console.error("\nSeed failed:", e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
