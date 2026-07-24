import { formatTime } from "@/lib/format";

// Compact one-line flight summary for a watch card: airline + outbound
// departure→arrival times. Renders nothing if no details were captured.
export default function FlightSummary({ details }) {
  const outbound = details?.slices?.[0];
  if (!outbound) return null;

  const airline =
    outbound.segments?.[0]?.airlineName || details.owner?.name || null;

  return (
    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
      {airline && (
        <span className="min-w-0 max-w-full truncate font-medium text-ink">
          {airline}
        </span>
      )}
      <span className="shrink-0">
        {formatTime(outbound.departingAt)} → {formatTime(outbound.arrivingAt)}
      </span>
      {outbound.stops > 0 && (
        <span className="shrink-0 text-xs">
          · {outbound.stops} stop{outbound.stops === 1 ? "" : "s"}
        </span>
      )}
    </div>
  );
}
