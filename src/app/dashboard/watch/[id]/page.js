import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import Card from "@/components/ui/Card";
import StatusBadge from "@/components/StatusBadge";
import WatchActions from "@/components/WatchActions";
import { PaperPlane } from "@/components/Logo";
import {
  formatMoney,
  formatDate,
  formatDateTime,
  timeAgo,
} from "@/lib/format";

export default async function WatchDetailPage({ params }) {
  const { id } = await params;
  const user = await getOrCreateUser();

  const watch = user
    ? await prisma.watch.findFirst({
        where: { id, userId: user.id },
        include: { alerts: { orderBy: { emailedAt: "desc" } } },
      })
    : null;

  if (!watch) notFound();

  // lastResult.price and alert.price are both stored in pence, like maxPrice.
  const foundPence = watch.lastResult?.price ?? null;

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/dashboard"
        className="text-sm font-semibold text-ink-soft hover:text-ink"
      >
        ← Back to watches
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-ink">
          {watch.departureCity}
          <PaperPlane className="h-6 w-6" />
          {watch.destinationCity}
        </h1>
        <StatusBadge status={watch.status} />
      </div>

      {/* Summary */}
      <Card className="mt-6 p-7">
        <div className="grid gap-6 sm:grid-cols-3">
          <Detail label="Target price">
            {formatMoney(watch.maxPrice, watch.currency)}
          </Detail>
          <Detail label="Trip">
            {watch.returnDate ? "Return" : "One-way"}
          </Detail>
          <Detail label={watch.returnDate ? "Outbound window" : "Travel window"}>
            {formatDate(watch.earliestDate)} – {formatDate(watch.latestDate)}
            <span className="text-sm font-normal text-ink-soft">
              {" "}
              ±{watch.flexDays}d
            </span>
          </Detail>
          {watch.returnDate && (
            <Detail label="Return around">
              {formatDate(watch.returnDate)}
              <span className="text-sm font-normal text-ink-soft">
                {" "}
                ±{watch.returnFlexDays}d
              </span>
            </Detail>
          )}
          <Detail label="Cheapest seen">
            {foundPence != null ? (
              <span
                className={
                  foundPence <= watch.maxPrice ? "text-coral-dark" : undefined
                }
              >
                {formatMoney(foundPence, watch.currency)}
              </span>
            ) : (
              "—"
            )}
          </Detail>
          <Detail label="Last checked">
            {timeAgo(watch.lastCheckedAt)}
          </Detail>
          <Detail label="Route codes">
            {watch.departureIata} → {watch.destinationIata}
          </Detail>
        </div>

        <div className="mt-7 border-t border-sky-50 pt-6">
          <WatchActions watch={watch} />
        </div>
      </Card>

      {/* Alert history */}
      <h2 className="mt-10 text-xl font-semibold text-ink">Alert history</h2>
      {watch.alerts.length === 0 ? (
        <p className="mt-3 text-ink-soft">
          No alerts yet. When a fare drops below{" "}
          {formatMoney(watch.maxPrice, watch.currency)}, it'll show up here and
          land in your inbox.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {watch.alerts.map((alert) => (
            <li key={alert.id}>
              <Card className="flex items-center justify-between p-5">
                <div>
                  <p className="text-lg font-semibold text-coral-dark">
                    {formatMoney(alert.price, watch.currency)}
                  </p>
                  <p className="text-sm text-ink-soft">
                    Departing {formatDate(alert.flightDate)}
                  </p>
                </div>
                <p className="text-sm text-ink-soft">
                  Emailed {formatDateTime(alert.emailedAt)}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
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
