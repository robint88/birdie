import { formatTime } from "@/lib/format";

// Compact one-line flight summary for a watch card: airline + outbound
// departure→arrival times. Renders nothing if no details were captured.
export default function FlightSummary({ details }) {
  const outbound = details?.slices?.[0];
  if (!outbound) return null;

  const airline =
    outbound.segments?.[0]?.airlineName || details.owner?.name || null;

  return (
    <div className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
      {airline && <span className="font-medium text-ink">{airline}</span>}
      <span>
        {formatTime(outbound.departingAt)} → {formatTime(outbound.arrivingAt)}
      </span>
      {outbound.stops > 0 && (
        <span className="text-xs">
          · {outbound.stops} stop{outbound.stops === 1 ? "" : "s"}
        </span>
      )}
    </div>
  );
}
