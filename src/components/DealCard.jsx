"use client";

import { formatMoney, formatDate } from "@/lib/format";

export default function DealCard({ deal }) {
  const outboundDateTime = new Date(deal.outboundDate);
  const outboundTime = deal.outboundTime ? deal.outboundTime : outboundDateTime.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const outboundDate = formatDate(outboundDateTime);

  let returnDateTime = null;
  let returnTime = null;
  let returnDateFormatted = null;
  if (deal.returnDate) {
    returnDateTime = new Date(deal.returnDate);
    returnTime = deal.returnTime ? deal.returnTime : returnDateTime.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    returnDateFormatted = formatDate(returnDateTime);
  }

  // Build Kiwi.com affiliate deep link (similar to watch booking links)
  const kiwiBuildUrl = () => {
    const params = new URLSearchParams({
      from_name: deal.departureIata,
      to_name: deal.destinationIata,
      departure: outboundDateTime.toISOString().split("T")[0],
      ...(returnDateTime && { return: returnDateTime.toISOString().split("T")[0] }),
      flyFrom: deal.departureIata,
      flyTo: deal.destinationIata,
      dateFrom: outboundDateTime.toISOString().split("T")[0],
      dateTo: outboundDateTime.toISOString().split("T")[0],
    });
    return `https://kiwi.com/?${params.toString()}`;
  };

  return (
    <div className="group rounded-card border border-border bg-card/40 p-6 transition-all hover:bg-card/80 hover:shadow-lg hover:-translate-y-0.5">
      {/* Header: Route + Airline */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-foreground">
            {deal.departureAirportName || deal.departureIata} → {deal.destinationAirportName || deal.destinationIata}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{deal.airline}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-sky">
            {formatMoney(deal.pricePence)}
          </p>
        </div>
      </div>

      {/* Dates and times */}
      <div className="mt-4 space-y-2 border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Outbound</p>
          <p className="text-sm font-medium text-foreground">
            {outboundDate} at {outboundTime}
          </p>
        </div>
        {returnDateFormatted && (
          <div>
            <p className="text-xs text-muted-foreground">Return</p>
            <p className="text-sm font-medium text-foreground">
              {returnDateFormatted} at {returnTime}
            </p>
          </div>
        )}
      </div>

      {/* Optional note */}
      {deal.note && (
        <p className="mt-3 text-xs italic text-muted-foreground">{deal.note}</p>
      )}

      {/* Price disclaimer */}
      <p className="mt-4 text-xs text-muted-foreground">
        Price correct as of {formatDate(new Date(deal.createdAt))} — always worth checking current pricing before booking.
      </p>

      {/* Booking links */}
      <div className="mt-6 space-y-2 border-t border-border pt-4">
        <div>
          <a
            href={kiwiBuildUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full rounded-lg bg-sky text-sky-foreground py-2 px-3 text-center text-sm font-semibold transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            Book via Kiwi.com
          </a>
        </div>

        {deal.directAirlineUrl && (
          <a
            href={deal.directAirlineUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full rounded-lg bg-coral text-coral-foreground py-2 px-3 text-center text-sm font-semibold transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            Book direct with {deal.airline}
          </a>
        )}
      </div>

      {/* Affiliate disclosure - small print at bottom */}
      <p className="mt-4 text-xs text-muted-foreground/70">
        Kiwi is an affiliate of Birdie. We get a small cut if you book through it, which helps keep Birdie running.
      </p>
    </div>
  );
}
