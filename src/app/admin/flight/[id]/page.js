import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { formatMoney, formatDate, formatDateTime } from "@/lib/format";
import Card from "@/components/ui/Card";
import FlightDetails from "@/components/FlightDetails";

export const metadata = { title: "Flight Details - Admin - Birdie" };

export default async function AdminFlightDetailPage({ params }) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;

  // Fail closed: no admin id configured, or not the admin → pretend it's not here.
  if (!adminId || userId !== adminId) {
    notFound();
  }

  const { id: priceCheckId } = await params;

  // Fetch the price check with all its details
  const priceCheck = await prisma.priceCheck.findUnique({
    where: { id: priceCheckId },
    include: {
      watch: {
        select: {
          id: true,
          departureCity: true,
          departureIata: true,
          destinationCity: true,
          destinationIata: true,
          tripDurationDays: true,
          isHouseRoute: true,
          userId: true,
        },
      },
    },
  });

  if (!priceCheck) {
    notFound();
  }

  return (
    <main className="bg-sky-wash min-h-dvh">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <Link href="/admin" className="text-sm font-semibold text-ink-soft hover:text-ink">
          ← Back to admin
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {priceCheck.watch.departureCity} → {priceCheck.watch.destinationCity}
          </h1>
          <p className="mt-2 text-ink-soft">
            Flight details from price check
          </p>
        </div>

        {/* Summary card */}
        <Card className="mt-6 p-7">
          <div className="grid gap-4 sm:grid-cols-3">
            <Detail label="Price found">
              {formatMoney(priceCheck.pricePence, "GBP")}
            </Detail>
            <Detail label="Checked at">
              {formatDateTime(priceCheck.checkedAt)}
            </Detail>
            <Detail label="Route codes">
              {priceCheck.watch.departureIata} → {priceCheck.watch.destinationIata}
            </Detail>
            <Detail label="Trip type">
              {priceCheck.watch.tripDurationDays ? "Round-trip" : "One-way"}
            </Detail>
            <Detail label="Source">
              {priceCheck.watch.isHouseRoute ? "House route (seeded)" : "User watch"}
            </Detail>
            <Detail label="Watch ID">
              <code className="text-xs font-mono text-ink-soft">{priceCheck.watch.id}</code>
            </Detail>
          </div>
        </Card>

        {/* Flight details section */}
        {priceCheck.details ? (
          <section className="mt-10">
            <h2 className="text-xl font-semibold text-foreground">Flight details</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">
              Full structured details from the flight offer.
            </p>
            <Card className="p-5">
              <FlightDetails details={priceCheck.details} />
            </Card>
          </section>
        ) : (
          <Card className="mt-6 p-5 text-center text-ink-soft">
            No detailed flight information available for this price check.
          </Card>
        )}
      </div>
    </main>
  );
}

function Detail({ label, children }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-1 text-lg font-semibold text-ink">{children}</p>
    </div>
  );
}
