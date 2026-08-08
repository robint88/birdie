import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import Logo from "@/components/Logo";
import Sparkline from "@/components/Sparkline";
import { formatMoney } from "@/lib/format";
import RouteAveragesTable from "@/components/RouteAveragesTable";
import WeeklyDealsTable from "@/components/WeeklyDealsTable";
import CollapsibleSection from "@/components/CollapsibleSection";
import { HOUSE_SYSTEM_CLERK_ID } from "@/lib/houseRoutes";

// Same city-to-airport mapping as checkWatches.js for consistent normalization
const AIRPORT_TO_CITY = {
  LHR: "LON", LGW: "LON", STN: "LON", LTN: "LON", LCY: "LON",
  CDG: "PAR", ORY: "PAR", BVA: "PAR",
  FCO: "ROM", CIA: "ROM",
  MXP: "MIL", LIN: "MIL",
  HHN: "FRA", TXL: "BER", BER: "BER",
  EIN: "AMS", SWO: "IST", PRG: "THL",
  ICN: "SEL", GMP: "SEL",
  NRT: "TYO", HND: "TYO",
  DMK: "BKK", PVG: "SHA", SHA: "SHA",
  JFK: "NYC", LGA: "NYC", EWR: "NYC",
  ORD: "CHI", MDW: "CHI",
  DFW: "DAL", DAL: "DAL",
  IAH: "HOU", HOU: "HOU",
  YYZ: "TOR", YTZ: "TOR", YVR: "VAC",
  GIG: "RIO", SDU: "RIO",
  GRU: "SAO", CGH: "SAO",
  EZE: "BUE", AEP: "BUE",
};

function normalizeDestination(iata) {
  return AIRPORT_TO_CITY[iata] || iata;
}

// City code to canonical city name mapping (for consistent display)
const CITY_NAMES = {
  LON: "London",
  PAR: "Paris",
  ROM: "Rome",
  MIL: "Milan",
  FRA: "Frankfurt",
  BER: "Berlin",
  AMS: "Amsterdam",
  VIE: "Vienna",
  MAD: "Madrid",
  IBZ: "Balearic Islands",
  ZAG: "Zagreb",
  IST: "Istanbul",
  PRG: "Prague",
  BUD: "Budapest",
  WAW: "Warsaw",
  ATH: "Athens",
  ZRH: "Zurich",
  GVA: "Geneva",
  LIS: "Lisbon",
  BCN: "Barcelona",
  SVQ: "Seville",
  AGP: "Málaga",
  SEL: "Seoul",
  TYO: "Tokyo",
  BKK: "Bangkok",
  HKG: "Hong Kong",
  SHA: "Shanghai",
  PEK: "Beijing",
  MNL: "Manila",
  SIN: "Singapore",
  KUL: "Kuala Lumpur",
  SYD: "Sydney",
  MEL: "Melbourne",
  BNE: "Brisbane",
  NYC: "New York",
  LAX: "Los Angeles",
  CHI: "Chicago",
  SFO: "San Francisco",
  DEN: "Denver",
  DAL: "Dallas",
  HOU: "Houston",
  TOR: "Toronto",
  VAC: "Vancouver",
  MEX: "Mexico City",
  RIO: "Rio de Janeiro",
  SAO: "São Paulo",
  BUE: "Buenos Aires",
  CPH: "Copenhagen",
  PMI: "Palma de Mallorca",
  MAN: "Manchester",
  BNA: "Nashville",
};

function getCityName(cityCode) {
  return CITY_NAMES[cityCode] || cityCode;
}

// Internal ops dashboard. NOT linked anywhere in the app and gated to a single
// Clerk user id (ADMIN_USER_ID). Everyone else - signed out, or a different
// signed-in user - gets a 404 so the route's existence isn't revealed.
export const dynamic = "force-dynamic";
export const metadata = { title: "Admin - Birdie" };

const DAY_MS = 24 * 60 * 60 * 1000;
const WATCH_STATUSES = ["active", "paused", "alerted", "expired"];

function num(n) {
  return (n ?? 0).toLocaleString("en-GB");
}

// Calculate the most recently completed week (Saturday to Friday)
function getMostRecentWeek() {
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday, 6 = Saturday

  // If today is Saturday (6), start the week from yesterday
  // Otherwise, calculate back to the most recent Saturday
  let daysToSubtract = dayOfWeek === 6 ? 1 : (dayOfWeek + 1) % 7;
  if (daysToSubtract === 0) daysToSubtract = 7; // Sunday means 7 days back

  const weekStart = new Date(now);
  weekStart.setUTCDate(weekStart.getUTCDate() - daysToSubtract);
  weekStart.setUTCHours(0, 0, 0, 0);

  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 6); // Saturday to Friday = 6 days later
  weekEnd.setUTCHours(23, 59, 59, 999);

  return { start: weekStart, end: weekEnd };
}

async function getWeeklyDeals(prisma) {
  const { start, end } = getMostRecentWeek();

  // Get all price checks for the week
  const priceChecks = await prisma.priceCheck.findMany({
    where: {
      checkedAt: { gte: start, lte: end }
    },
    include: {
      watch: {
        select: {
          departureIata: true,
          destinationIata: true,
          tripDurationDays: true,
        }
      }
    }
  });

  // Get route averages for calculating percentage deals
  const routeAverages = await prisma.routeAverage.findMany();
  const avgByRoute = {};
  for (const route of routeAverages) {
    const key = `${route.departureIata}|${route.destinationIata}|${route.tripType}`;
    avgByRoute[key] = { average: route.averagePricePence, count: route.count };
  }

  // Cheapest absolute prices: top 15 lowest prices
  const sortedByPrice = priceChecks
    .map(pc => ({
      id: pc.id,
      departureIata: pc.watch.departureIata,
      destinationIata: pc.watch.destinationIata,
      tripType: pc.watch.tripDurationDays ? "return" : "one-way",
      pricePence: pc.pricePence,
      checkedAt: pc.checkedAt,
    }))
    .sort((a, b) => a.pricePence - b.pricePence)
    .slice(0, 15);

  // Best percentage deals: only routes with ≥5 data points
  const dealsMap = new Map();
  for (const pc of priceChecks) {
    const tripType = pc.watch.tripDurationDays ? "return" : "one-way";
    const key = `${pc.watch.departureIata}|${pc.watch.destinationIata}|${tripType}`;
    const routeAvg = avgByRoute[key];

    // Only include if route has enough data points
    if (routeAvg && routeAvg.count >= 5) {
      const percentageBelow = ((routeAvg.average - pc.pricePence) / routeAvg.average) * 100;

      // Only track genuine deals (positive percentages, i.e., prices below average)
      if (percentageBelow > 0) {
        if (!dealsMap.has(key) || percentageBelow > dealsMap.get(key).percentageBelow) {
          dealsMap.set(key, {
            id: pc.id,
            departureIata: pc.watch.departureIata,
            destinationIata: pc.watch.destinationIata,
            tripType,
            pricePence: pc.pricePence,
            percentageBelow,
            checkedAt: pc.checkedAt,
          });
        }
      }
    }
  }

  const percentageDeals = Array.from(dealsMap.values()).sort((a, b) => b.percentageBelow - a.percentageBelow);

  return {
    cheapestPrices: sortedByPrice,
    percentageDeals,
    week: { start, end },
  };
}

export default async function AdminPage() {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;

  // Fail closed: no admin id configured, or not the admin → pretend it's not here.
  if (!adminId || userId !== adminId) {
    notFound();
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const last7 = new Date(now.getTime() - 7 * DAY_MS);
  const last30 = new Date(now.getTime() - 30 * DAY_MS);

  // "Real demand" metrics exclude the seeded house routes and their system user.
  const realUser = { clerkId: { not: HOUSE_SYSTEM_CLERK_ID } };
  const realWatch = { isHouseRoute: false };

  const weeklyDeals = await getWeeklyDeals(prisma);

  const [
    totalUsers,
    users7,
    users30,
    totalWatches,
    watchesByStatus,
    routeGroups,
    topDestinations,
    houseRoutes,
    checksToday,
    checks7,
    checks30,
    checksAll,
    alertEmails7,
    confirmedBookings,
    confirmedBookingsCount,
    allUsers,
    allAlerts,
    routeAverages,
    usersWithWatchCounts,
  ] = await Promise.all([
    prisma.user.count({ where: realUser }),
    prisma.user.count({ where: { ...realUser, createdAt: { gte: last7 } } }),
    prisma.user.count({ where: { ...realUser, createdAt: { gte: last30 } } }),
    prisma.watch.count({ where: realWatch }),
    prisma.watch.groupBy({ by: ["status"], where: realWatch, _count: { _all: true } }),
    prisma.watch.groupBy({ by: ["departureIata", "destinationIata"], where: realWatch }),
    // Most-watched destinations (grouped by normalized destination IATA to avoid
    // fragmentation between city codes like SEL and specific airports like ICN).
    prisma.watch.groupBy({
      by: ["destinationIata", "destinationCity"],
      where: realWatch,
      _count: { _all: true },
    }),
    // Seeded house routes, with their most recent checks for the sparkline.
    prisma.watch.findMany({
      where: { isHouseRoute: true },
      orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }],
      include: {
        priceChecks: {
          orderBy: { checkedAt: "desc" },
          take: 7,
          select: { pricePence: true, checkedAt: true },
        },
      },
    }),
    // API-call volume counts ALL price checks (house routes really do call the
    // API), so this reflects true usage/cost rather than user demand.
    prisma.priceCheck.count({ where: { checkedAt: { gte: startOfToday } } }),
    prisma.priceCheck.count({ where: { checkedAt: { gte: last7 } } }),
    prisma.priceCheck.count({ where: { checkedAt: { gte: last30 } } }),
    prisma.priceCheck.count(),
    // Alert emails: one Alert row is created per notified user (emailedAt is set
    // at creation). House routes never alert, but exclude them via the watch
    // relation anyway, consistent with the real-demand filters above.
    prisma.alert.count({
      where: { emailedAt: { gte: last7 }, watch: { isHouseRoute: false } },
    }),
    // Confirmed bookings - self-reported by users, not verified. Includes optional
    // booking reference numbers if provided.
    prisma.alert.findMany({
      where: { bookingConfirmed: true, watch: { isHouseRoute: false } },
      orderBy: { bookingConfirmedAt: "desc" },
      include: { watch: true },
      take: 50,
    }),
    prisma.alert.count({
      where: { bookingConfirmed: true, watch: { isHouseRoute: false } },
    }),
    // Time to first alert: fetch all real users and their earliest alert (if any).
    prisma.user.findMany({
      where: realUser,
      select: { id: true, createdAt: true },
    }),
    prisma.alert.findMany({
      where: { watch: { isHouseRoute: false } },
      select: { watchId: true, emailedAt: true, watch: { select: { userId: true } } },
      orderBy: { emailedAt: "asc" },
    }),
    // Route averages: all routes with running average prices.
    prisma.routeAverage.findMany({
      orderBy: [{ departureIata: "asc" }, { destinationIata: "asc" }, { tripType: "asc" }],
    }),
    // Get watch count for each real user (for median calculation)
    prisma.user.findMany({
      where: realUser,
      select: {
        id: true,
        _count: { select: { watches: { where: { isHouseRoute: false } } } },
      },
    }),
  ]);

  // For each route average, find the priceCheckId of the lowest price
  // This enables linking from route averages to flight details
  const routeAveragesWithIds = await Promise.all(
    routeAverages.map(async (route) => {
      if (!route.lowestPricePence) {
        return { ...route, lowestPriceCheckId: null };
      }
      const priceCheck = await prisma.priceCheck.findFirst({
        where: {
          pricePence: route.lowestPricePence,
          watch: {
            departureIata: route.departureIata,
            destinationIata: route.destinationIata,
            tripDurationDays: route.tripType === "return" ? { not: null } : null,
          },
        },
        select: { id: true },
        orderBy: { checkedAt: "desc" },
        take: 1,
      });
      return { ...route, lowestPriceCheckId: priceCheck?.id || null };
    })
  );

  // Normalize destinations: group by city code instead of raw airport codes.
  // This consolidates SEL + ICN into one "Seoul" entry, etc.
  // Use canonical city names from CITY_NAMES mapping for consistent display.
  const destinationsByNormalizedCode = {};
  for (const dest of topDestinations) {
    const normalizedCode = normalizeDestination(dest.destinationIata);
    if (!destinationsByNormalizedCode[normalizedCode]) {
      destinationsByNormalizedCode[normalizedCode] = {
        destinationIata: normalizedCode,
        destinationCity: getCityName(normalizedCode),
        _count: { _all: 0 },
      };
    }
    destinationsByNormalizedCode[normalizedCode]._count._all += dest._count._all;
  }

  // Convert back to array, sort by count, take top 10
  const normalizedTopDestinations = Object.values(destinationsByNormalizedCode)
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 10);

  // Normalise status counts so every status shows, even at zero.
  const statusCounts = Object.fromEntries(WATCH_STATUSES.map((s) => [s, 0]));
  for (const row of watchesByStatus) {
    statusCounts[row.status] = row._count._all;
  }
  const uniqueRoutes = routeGroups.length;

  // Time to first alert: group alerts by user, find earliest per user, bucket by time elapsed.
  const alertsByUser = {};
  for (const alert of allAlerts) {
    const userId = alert.watch.userId;
    if (!alertsByUser[userId]) {
      alertsByUser[userId] = alert.emailedAt;
    }
  }

  // Calculate median watches per user
  const watchCounts = usersWithWatchCounts.map((u) => u._count.watches).sort((a, b) => a - b);
  const medianWatchesPerUser =
    watchCounts.length === 0
      ? "—"
      : watchCounts.length % 2 === 1
      ? watchCounts[Math.floor(watchCounts.length / 2)]
      : ((watchCounts[watchCounts.length / 2 - 1] + watchCounts[watchCounts.length / 2]) / 2).toFixed(2);

  const averageWatchesPerUser = totalUsers > 0 ? (totalWatches / totalUsers).toFixed(2) : 0;

  const timeBuckets = {
    within24h: 0,
    day1to3: 0,
    day3to7: 0,
    day7to30: 0,
    over30d: 0,
    noAlert: 0,
  };

  const HOUR_MS = 60 * 60 * 1000;

  for (const user of allUsers) {
    if (!alertsByUser[user.id]) {
      timeBuckets.noAlert += 1;
      continue;
    }

    const firstAlertTime = new Date(alertsByUser[user.id]).getTime();
    const signupTime = new Date(user.createdAt).getTime();
    const elapsedMs = firstAlertTime - signupTime;

    if (elapsedMs <= 24 * HOUR_MS) {
      timeBuckets.within24h += 1;
    } else if (elapsedMs <= 3 * DAY_MS) {
      timeBuckets.day1to3 += 1;
    } else if (elapsedMs <= 7 * DAY_MS) {
      timeBuckets.day3to7 += 1;
    } else if (elapsedMs <= 30 * DAY_MS) {
      timeBuckets.day7to30 += 1;
    } else {
      timeBuckets.over30d += 1;
    }
  }

  return (
    <main className="bg-sky-wash min-h-dvh">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center justify-between">
          <Logo href="/admin" />
          <span className="rounded-full bg-ink/5 px-3 py-1 text-xs font-semibold text-ink-soft">
            Admin · internal
          </span>
        </div>

        <h1 className="mt-8 text-3xl font-bold tracking-tight text-ink">
          Ops dashboard
        </h1>
        <p className="mt-1 text-ink-soft">
          Live operational metrics. Only you can see this page.
        </p>

        <div className="mt-6 mb-6 flex gap-3">
          <a
            href="/admin/deals"
            className="inline-flex items-center gap-2 rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-white transition-all hover:shadow-lg hover:-translate-y-0.5"
          >
            ➜ Manage Deals
          </a>
        </div>

        <nav className="flex flex-wrap gap-2 border-b border-sky-100 pb-4">
          <NavLink href="#users">Users</NavLink>
          <NavLink href="#watches">Watches</NavLink>
          <NavLink href="#time-to-alert">Time to Alert</NavLink>
          <NavLink href="#destinations">Destinations</NavLink>
          <NavLink href="#api-volume">API Volume</NavLink>
          <NavLink href="#weekly-deals">Weekly Deals</NavLink>
          <NavLink href="#emails">Emails</NavLink>
          <NavLink href="#bookings">Bookings</NavLink>
          <NavLink href="#house-routes">House Routes</NavLink>
          <NavLink href="#route-averages">Route Averages</NavLink>
        </nav>

        <Section title="Users" id="users">
          <Stat label="Total users" value={num(totalUsers)} />
          <Stat label="New - last 7 days" value={num(users7)} />
          <Stat label="New - last 30 days" value={num(users30)} />
          <Stat label="Average watches per user" value={averageWatchesPerUser} />
          <Stat label="Median watches per user" value={medianWatchesPerUser} />
        </Section>

        <Section title="Watches" id="watches">
          <Stat label="Total watches" value={num(totalWatches)} />
          <Stat label="Active" value={num(statusCounts.active)} />
          <Stat label="Paused" value={num(statusCounts.paused)} />
          <Stat label="Alerted" value={num(statusCounts.alerted)} />
          <Stat label="Expired" value={num(statusCounts.expired)} />
          <Stat
            label="Unique routes tracked"
            value={num(uniqueRoutes)}
            hint="Distinct departure → destination pairs"
          />
        </Section>

        <Section
          title="Time to first alert"
          id="time-to-alert"
          note="How long users waited for their first alert after signing up. Mutually exclusive buckets."
        >
          <Stat
            label="Within 24 hours"
            value={num(timeBuckets.within24h)}
            hint="Same-day conversion"
          />
          <Stat
            label="1-3 days"
            value={num(timeBuckets.day1to3)}
            hint="Early engagers"
          />
          <Stat
            label="3-7 days"
            value={num(timeBuckets.day3to7)}
            hint="First week"
          />
          <Stat
            label="7-30 days"
            value={num(timeBuckets.day7to30)}
            hint="First month"
          />
          <Stat
            label="30+ days"
            value={num(timeBuckets.over30d)}
            hint="Patient (or inactive)"
          />
          <Stat
            label="No alert yet"
            value={num(timeBuckets.noAlert)}
            hint="Still waiting or bounced"
          />
        </Section>

        <section id="destinations" className="mt-10">
          <h2 className="text-xl font-semibold text-ink">
            Most popular destinations
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Top 10 destinations by number of watches (normalized by city code).
          </p>
          <div className="mt-4 rounded-card border border-sky-50 bg-white p-5 shadow-soft">
            {normalizedTopDestinations.length === 0 ? (
              <p className="text-sm text-ink-soft">No watches yet.</p>
            ) : (
              <ol className="divide-y divide-sky-50">
                {normalizedTopDestinations.map((d, i) => (
                  <li
                    key={d.destinationIata}
                    className="flex items-center justify-between py-2"
                  >
                    <span className="text-ink">
                      <span className="mr-3 inline-block w-5 text-right text-ink-soft">
                        {i + 1}.
                      </span>
                      {d.destinationCity} <span className="text-xs text-ink-soft">({d.destinationIata})</span>
                    </span>
                    <span className="font-semibold text-ink">
                      {num(d._count._all)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <Section
          title="API call volume"
          id="api-volume"
          note="Approximate - one per price check (includes house routes, which do call the API). Return-trip watches make several Duffel calls per check, so real usage is somewhat higher."
        >
          <Stat label="Today" value={num(checksToday)} />
          <Stat label="Last 7 days" value={num(checks7)} />
          <Stat label="Last 30 days" value={num(checks30)} />
          <Stat label="All-time total" value={num(checksAll)} />
        </Section>

        <Section
          title="Emails sent - last 7 days"
          id="emails"
          note="Split by type, not blended. Excludes the house-routes system user (house routes never alert, and welcome counts real signups only)."
        >
          <Stat
            label="Alert emails sent"
            value={num(alertEmails7)}
            hint="Real users whose watch target price was met"
          />
          <Stat
            label="Welcome emails sent"
            value={num(users7)}
            hint="One per new signup"
          />
        </Section>

        {/* Confirmed bookings - self-reported by users */}
        <section id="bookings" className="mt-10">
          <h2 className="text-xl font-semibold text-ink">Confirmed bookings</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Self-reported bookings (users confirmed they booked). Not verified or
            linked to real booking data.
          </p>
          <div className="mt-4 rounded-card border border-sky-50 bg-white p-5 shadow-soft">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">
                Total: {num(confirmedBookingsCount)}
              </span>
              {confirmedBookingsCount > 50 && (
                <span className="text-xs text-ink-soft">
                  Showing latest 50
                </span>
              )}
            </div>
            {confirmedBookings.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No confirmed bookings yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-sky-50">
                    <tr>
                      <th className="text-left py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">Route</th>
                      <th className="text-right py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">Price</th>
                      <th className="text-left py-2 px-2 font-semibold text-ink-soft text-xs uppercase tracking-wide">Booking Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-50">
                    {confirmedBookings.map((alert) => (
                      <tr key={alert.id}>
                        <td className="py-2 px-2 text-ink">
                          {alert.watch.departureCity} → {alert.watch.destinationCity}
                        </td>
                        <td className="py-2 px-2 text-right text-ink font-semibold">
                          {formatMoney(alert.price, alert.watch.currency)}
                        </td>
                        <td className="py-2 px-2 text-ink-soft">
                          {alert.bookingReference ? (
                            <code className="bg-ink/5 px-2 py-0.5 rounded text-xs font-mono">
                              {alert.bookingReference}
                            </code>
                          ) : (
                            <span className="text-xs text-ink-soft/60">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Seeded house routes - visually separated from the real-demand metrics. */}
        <CollapsibleSection id="house-routes" title="House routes" className="mt-12">
          <div className="rounded-card border-2 border-dashed border-ink/15 bg-ink/3 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-ink/10 px-3 py-1 text-xs font-semibold text-ink-soft">
                Seeded · not user demand
              </span>
            </div>
            <p className="text-sm text-ink-soft">
              Internal routes tracked daily for price history/content. Excluded
              from every user-metric above. {houseRoutes.length} route
              {houseRoutes.length === 1 ? "" : "s"}.
            </p>

            {houseRoutes.length === 0 ? (
              <p className="mt-4 text-sm text-ink-soft">
                None seeded yet - run scripts/seed-house-routes.mjs.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-ink/5">
                {houseRoutes.map((r) => {
                  // priceChecks come newest-first; sparkline wants chronological.
                  const chrono = [...r.priceChecks].reverse();
                  const latest =
                    r.priceChecks[0]?.pricePence ?? r.lastResult?.price ?? null;
                  return (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-4 py-2.5"
                    >
                      <span className="min-w-0 truncate text-sm">
                        <span className="font-semibold text-ink">
                          {r.departureIata} → {r.destinationIata}
                        </span>
                        <span className="ml-2 text-ink-soft">
                          {r.departureCity} → {r.destinationCity}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-4">
                        <Sparkline values={chrono.map((c) => c.pricePence)} />
                        <span className="w-16 text-right text-sm font-semibold text-ink">
                          {latest != null ? formatMoney(latest, r.currency) : "-"}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </CollapsibleSection>

        {/* Weekly deals - best prices and percentage deals for the week */}
        <CollapsibleSection id="weekly-deals" title="Weekly deals" className="mt-12">
          <p className="text-sm text-ink-soft">
            Best prices and deals found this week (Saturday – Friday). Two views: cheapest absolute prices and best percentage discounts for routes with sufficient data.
          </p>
          <div className="mt-4 rounded-card border border-sky-50 bg-white p-5 shadow-soft">
            <WeeklyDealsTable
              cheapestPrices={weeklyDeals.cheapestPrices}
              percentageDeals={weeklyDeals.percentageDeals}
              week={weeklyDeals.week}
            />
          </div>
        </CollapsibleSection>

        {/* Route averages - running averages across all searches */}
        <CollapsibleSection id="route-averages" title="Route averages" className="mt-12">
          <p className="text-sm text-ink-soft">
            Running average price by route and trip type, across all searches (user watches + house routes).
          </p>
          <div className="mt-4 rounded-card border border-sky-50 bg-white p-5 shadow-soft">
            {routeAverages.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No route data yet - averages will populate as price checks run.
              </p>
            ) : (
              <RouteAveragesTable routeAverages={routeAveragesWithIds} />
            )}
          </div>
        </CollapsibleSection>
      </div>
    </main>
  );
}

function NavLink({ href, children }) {
  return (
    <a
      href={href}
      className="px-3 py-1.5 rounded-full text-sm font-medium transition-all bg-sky/15 text-sky hover:bg-sky hover:text-white"
    >
      {children}
    </a>
  );
}

function Section({ title, note, id, children }) {
  return (
    <section id={id} className="mt-10">
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      {note && <p className="mt-1 max-w-2xl text-sm text-ink-soft">{note}</p>}
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {children}
      </div>
    </section>
  );
}

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-card border border-sky-50 bg-white p-5 shadow-soft">
      <p className="text-xs uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-1 text-3xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}
