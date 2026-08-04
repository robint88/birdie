import Link from "next/link";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/StatusBadge";
import FlightSummary from "@/components/FlightSummary";
import { PaperPlane } from "@/components/Logo";
import { formatMoney, formatDate, timeAgo } from "@/lib/format";
import { effectiveStatus } from "@/lib/expiry";

// A single watch summarised as a card on the dashboard grid.
export default function WatchCard({ watch }) {
  // Use lowestPricePence (all-time minimum), not lastResult.price (latest check).
  const foundPence = watch.lowestPricePence ?? null;
  const details = watch.lastResult?.details ?? null;
  // Show expiry immediately, even if the cron hasn't flipped the DB status yet.
  const status = effectiveStatus(watch);
  const isExpired = status === "expired";

  const foundUnderBudget = foundPence != null && foundPence <= watch.maxPrice;

  return (
    <Card
      as={Link}
      href={`/dashboard/watch/${watch.id}`}
      className={`block min-w-0 p-6 transition-transform hover:-translate-y-1 hover:shadow-lift ${
        isExpired ? "opacity-60 saturate-[0.6]" : ""
      } ${foundUnderBudget ? "bg-land/10 border-land/40" : ""}`}
    >
      <div>
        {/* Route on its own line so long place names get the full width. */}
        <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-muted-foreground">
          <span className="truncate">{watch.departureCity}</span>
          <PaperPlane className="h-4 w-4 shrink-0" />
          <span className="truncate font-semibold text-foreground">
            {watch.destinationCity}
          </span>
        </div>
        {/* Badges below the route, wrapping as needed. */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={status} pauseReason={watch.pauseReason} />
          {foundPence && foundPence > watch.maxPrice && foundPence <= watch.maxPrice * 1.05 && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              Getting close
            </span>
          )}
          {watch.tripDurationDays != null && (
            <span className="rounded-full bg-sky/20 px-2 py-0.5 text-[11px] font-semibold text-sky">
              Return
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Target price
          </p>
          <p className="text-2xl font-bold text-foreground">
            {formatMoney(watch.maxPrice, watch.currency)}
          </p>
        </div>
        {foundPence != null && (
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Cheapest seen
            </p>
            <p
              className={`text-lg font-semibold ${
                foundPence <= watch.maxPrice ? "text-coral" : "text-foreground"
              }`}
            >
              {formatMoney(foundPence, watch.currency)}
            </p>
          </div>
        )}
      </div>

      {/* Key flight details from the last result (airline + times). */}
      <FlightSummary details={details} />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="min-w-0">
          {formatDate(watch.departureDate)} · ±{watch.flexDays}d
          {watch.tripDurationDays != null && (
            <>
              {" "}
              · {watch.tripDurationDays}d trip ±{watch.durationFlexDays}
            </>
          )}
        </span>
        <span className="shrink-0">Checked {timeAgo(watch.lastCheckedAt)}</span>
      </div>
    </Card>
  );
}
