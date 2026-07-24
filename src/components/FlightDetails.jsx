import { formatDate, formatTime, formatDuration } from "@/lib/format";

// One flight direction (a "slice"): a headline of times/airports plus the
// airline, flight number(s), aircraft and stops. Handles multi-segment slices.
function SliceRow({ slice, label }) {
  if (!slice) return null;
  const airlines = [
    ...new Set(slice.segments.map((s) => s.airlineName).filter(Boolean)),
  ].join(", ");
  const flightNos = slice.segments
    .map((s) => s.flightNumber)
    .filter(Boolean)
    .join(", ");
  const duration = formatDuration(slice.durationISO);

  return (
    <div className="rounded-2xl border border-sky-50 bg-cream/40 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-sky-700">
          {label}
        </span>
        <span className="text-xs text-ink-soft">
          {formatDate(slice.departingAt)}
        </span>
      </div>

      <div className="mt-2 flex items-baseline gap-3">
        <span className="text-lg font-bold text-ink">
          {formatTime(slice.departingAt)}
        </span>
        <span className="text-ink-soft">{slice.origin}</span>
        <span className="flex-1 border-t border-dashed border-sky-200" />
        <span className="text-ink-soft">{slice.destination}</span>
        <span className="text-lg font-bold text-ink">
          {formatTime(slice.arrivingAt)}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
        {airlines && <span className="font-medium text-ink">{airlines}</span>}
        {flightNos && <span>· {flightNos}</span>}
        {duration && <span>· {duration}</span>}
        <span>
          ·{" "}
          {slice.stops === 0
            ? "Direct"
            : `${slice.stops} stop${slice.stops === 1 ? "" : "s"}`}
        </span>
        {slice.segments[0]?.aircraft && (
          <span>· {slice.segments[0].aircraft}</span>
        )}
      </div>
    </div>
  );
}

// Full structured flight details for a captured offer (lastResult or an Alert).
export default function FlightDetails({ details }) {
  if (!details || !details.slices?.length) {
    return <p className="text-sm text-ink-soft">No flight details captured.</p>;
  }

  const isReturn = details.slices.length > 1;

  return (
    <div className="space-y-3">
      <SliceRow
        slice={details.slices[0]}
        label={isReturn ? "Outbound" : "Flight"}
      />
      {isReturn && <SliceRow slice={details.slices[1]} label="Return" />}

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
        {details.cabinClass && <span>Cabin: {details.cabinClass}</span>}
        {details.owner?.name && <span>Airline: {details.owner.name}</span>}
        {details.offerId && <span>Offer: {details.offerId}</span>}
      </div>
    </div>
  );
}
