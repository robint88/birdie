import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/StatusBadge";
import WatchActions from "@/components/WatchActions";
import FlightDetails from "@/components/FlightDetails";
import PriceHistoryChart from "@/components/PriceHistoryChart";
import ShareDealButton from "@/components/ShareDealButton";
import TimeAgo from "@/components/TimeAgo";
import { PaperPlane } from "@/components/Logo";
import {
  formatMoney,
  formatDate,
  formatDateTime,
} from "@/lib/format";
import { effectiveStatus, lastSearchDate } from "@/lib/expiry";
import { buildKiwiUrl } from "@/lib/buildKiwiUrl";
import { buildBookingFlightsUrl, buildBookingHotelsUrl } from "@/lib/buildBookingUrl";

export default async function WatchDetailPage({ params }) {
  const { id } = await params;
  const user = await getOrCreateUser();

  const watch = user
    ? await prisma.watch.findFirst({
        where: { id, userId: user.id },
        include: {
          alerts: { orderBy: { emailedAt: "desc" } },
          // Chronological history for the price chart. No cap yet - fine at v1
          // volume; add a range/limit here once histories get long.
          priceChecks: {
            orderBy: { checkedAt: "asc" },
            select: { pricePence: true, checkedAt: true },
          },
        },
      })
    : null;

  if (!watch) notFound();

  // Mark all alerts for this watch as read when user visits the detail page
  if (watch.alerts.length > 0) {
    await prisma.alert.updateMany({
      where: {
        watchId: watch.id,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });
  }

  // lastResult.price and alert.price are both stored in pence, like maxPrice.
  const foundPence = watch.lastResult?.price ?? null;
  // Calculate true historical minimum from price checks, not just latest.
  const lowestPricePence =
    watch.priceChecks.length > 0
      ? Math.min(...watch.priceChecks.map((pc) => pc.pricePence))
      : null;
  // Reflect expiry immediately, even before the cron flips the DB status.
  const status = effectiveStatus(watch);
  const isExpired = status === "expired";

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <Link
        href="/dashboard"
        className="text-sm font-semibold text-ink-soft hover:text-ink"
      >
        ← Back to watches
      </Link>

      <div className="mt-4 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xl font-bold tracking-tight text-ink sm:gap-x-3 sm:text-3xl">
          <span className="wrap-break-word">{watch.departureCity}</span>
          <PaperPlane className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
          <span className="wrap-break-word">{watch.destinationCity}</span>
        </h1>
        <div className="shrink-0">
          <StatusBadge status={status} pauseReason={watch.pauseReason} />
        </div>
      </div>

      {isExpired && (
        <div className="mt-5 rounded-card border border-ink/10 bg-ink/5 px-5 py-4 text-sm text-ink-soft">
          This watch has <strong className="text-ink">expired</strong> - its
          travel window passed on {formatDate(lastSearchDate(watch))}, so Birdie
          is no longer checking prices for it. Your alert history is kept below.
          To watch this trip again, create a new watch with future dates.
        </div>
      )}

      {/* Summary */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold text-foreground">Watch details</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Your price target and search parameters.
        </p>
        <Card className="p-5">
          <div className="grid gap-4 sm:gap-6 sm:grid-cols-3">
            <Detail label="Target price">
              {formatMoney(watch.maxPrice, watch.currency)}
            </Detail>
            <Detail label="Trip">
              {watch.tripDurationDays != null ? "Return" : "One-way"}
            </Detail>
            <Detail label="Departure">
              {formatDate(watch.departureDate)}
              <span className="text-sm font-normal text-ink-soft">
                {" "}
                ±{watch.flexDays}d
              </span>
            </Detail>
            {watch.tripDurationDays != null && (
              <Detail label="Trip length">
                {watch.tripDurationDays} days
                <span className="text-sm font-normal text-ink-soft">
                  {" "}
                  ±{watch.durationFlexDays}
                </span>
              </Detail>
            )}
            <Detail label="Cheapest seen">
              {lowestPricePence != null ? (
                <span
                  className={
                    lowestPricePence <= watch.maxPrice ? "text-coral-dark" : undefined
                  }
                >
                  {formatMoney(lowestPricePence, watch.currency)}
                </span>
              ) : (
                "-"
              )}
            </Detail>
            <Detail label="Last checked">
              <TimeAgo value={watch.lastCheckedAt} />
            </Detail>
            <Detail label="Route codes">
              {watch.departureIata} → {watch.destinationIata}
            </Detail>
          </div>

          <div className="mt-7 border-t border-sky-50 pt-6">
            <WatchActions watch={watch} status={status} />
          </div>
        </Card>
      </section>

      {/* Alert history - moved above Latest flight found */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-foreground">Alert history</h2>
        {watch.alerts.length === 0 ? (
          <p className="mt-3 text-ink-soft">
            No alerts yet. When a fare drops below{" "}
            {formatMoney(watch.maxPrice, watch.currency)}, it'll show up here and
            land in your inbox.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {watch.alerts.map((alert) => {
              // Build per-alert Kiwi deep-link using alert's specific dates
              const alertDepDate = new Date(alert.flightDate);
              const alertDeparture = alertDepDate.toISOString().split("T")[0];

              // Use actual return date from flight data if available, otherwise calculate
              // Match the displayed "Return" date which uses the return flight's DEPARTURE date (same as FlightDetails)
              let alertReturnDate = null;
              if (alert.rawResult?.slices && alert.rawResult.slices.length > 1) {
                // For round-trip: use the return flight's departure date (matches what's displayed on the page)
                const returnSlice = alert.rawResult.slices[alert.rawResult.slices.length - 1];
                if (returnSlice.departingAt) {
                  const returnDeparture = new Date(returnSlice.departingAt);
                  alertReturnDate = returnDeparture.toISOString().split("T")[0];
                }
              } else if (watch.tripDurationDays) {
                // Fallback: calculate from trip duration (for one-way watches or if rawResult unavailable)
                const alertRetDate = new Date(alertDepDate);
                alertRetDate.setDate(alertRetDate.getDate() + watch.tripDurationDays);
                alertReturnDate = alertRetDate.toISOString().split("T")[0];
              }

              const alertKiwiUrl = buildKiwiUrl(watch.departureIata, watch.destinationIata, alertDeparture, alertReturnDate);
              const alertBookingFlightsUrl = buildBookingFlightsUrl(watch.departureIata, watch.destinationIata, alertDeparture, alertReturnDate);
              const alertBookingHotelsUrl = buildBookingHotelsUrl(watch.destinationCity, alertDeparture, alertReturnDate);

              return (
                <li key={alert.id}>
                  <Card className="p-5">
                    <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
                      <p className="text-lg font-semibold text-coral-dark">
                        {formatMoney(alert.price, watch.currency)}
                      </p>
                      <p className="text-xs text-ink-soft sm:text-sm">
                        Emailed {formatDateTime(alert.emailedAt)}
                      </p>
                    </div>
                    {alert.rawResult ? (
                      <div className="mt-4">
                        <FlightDetails details={alert.rawResult} />
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-ink-soft">
                        Departing {formatDate(alert.flightDate)}
                      </p>
                    )}

                    {/* Flights section */}
                    <div className="mt-4 pt-4 border-t border-sky-50">
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Flights</h4>
                      <div className="flex flex-col gap-2 sm:gap-2">
                        <a
                          href={alertKiwiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer active:translate-y-0"
                          style={{ backgroundColor: "#8EE53F", color: "#000" }}
                          onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                          onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                        >
                          Kiwi.com →
                        </a>
                        <a
                          href={alertBookingFlightsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer active:translate-y-0"
                          style={{ backgroundColor: "#003580" }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#001d3d"}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#003580"}
                        >
                          Booking.com →
                        </a>
                      </div>
                    </div>

                    {/* Hotels section */}
                    <div className="mt-4 pt-4 border-t border-sky-50">
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Hotels</h4>
                      <a
                        href={alertBookingHotelsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white shadow hover:shadow-lg hover:-translate-y-1 transition-all cursor-pointer active:translate-y-0"
                        style={{ backgroundColor: "#003580" }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#001d3d"}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#003580"}
                      >
                        Booking.com
                      </a>
                      <p className="mt-2 text-xs text-ink-soft">
                        Using these links costs you nothing extra. We get a small cut if you book through them, which helps keep Birdie running.
                      </p>
                    </div>

                    <div className="mt-4 pt-4 border-t border-sky-50">
                      <ShareDealButton
                        departure={watch.departureCity}
                        destination={watch.destinationCity}
                        price={alert.price}
                        currency={watch.currency}
                      />
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Latest flight found - full details from the last check */}
      {watch.lastResult?.details && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Latest flight found
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            The cheapest matching flight from the last check
            {foundPence != null
              ? ` - ${formatMoney(foundPence, watch.currency)}`
              : ""}
            .
          </p>
          <Card className="p-5">
            <FlightDetails details={watch.lastResult.details} />
          </Card>
        </section>
      )}

      {/* Price history */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-foreground">Price history</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          The cheapest fare Birdie found on each daily check.
        </p>
        <Card className="p-5">
          <PriceHistoryChart
            checks={watch.priceChecks}
            maxPrice={watch.maxPrice}
            currency={watch.currency}
          />
        </Card>
      </section>
    </div>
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
