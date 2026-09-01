"use client";

import { formatMoney, formatDate } from "@/lib/format";
import { buildKiwiUrl } from "@/lib/buildKiwiUrl";
import { buildBookingFlightsUrl, buildBookingHotelsUrl, extractDomain } from "@/lib/buildBookingUrl";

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

  const kiwiBuildUrl = () => {
    const departureDate = outboundDateTime.toISOString().split("T")[0];
    const returnDate = returnDateTime ? returnDateTime.toISOString().split("T")[0] : null;
    return buildKiwiUrl(deal.departureIata, deal.destinationIata, departureDate, returnDate);
  };

  const bookingFlightsUrl = () => {
    const departureDate = outboundDateTime.toISOString().split("T")[0];
    const returnDate = returnDateTime ? returnDateTime.toISOString().split("T")[0] : null;
    return buildBookingFlightsUrl(deal.departureIata, deal.destinationIata, departureDate, returnDate);
  };

  const bookingHotelsUrl = () => {
    const departureDate = outboundDateTime.toISOString().split("T")[0];
    const returnDate = returnDateTime ? returnDateTime.toISOString().split("T")[0] : null;
    return buildBookingHotelsUrl(deal.destinationCity, departureDate, returnDate);
  };

  const partnerDomain = deal.directAirlineUrl ? extractDomain(deal.directAirlineUrl) : null;

  return (
    <div className="group rounded-card border border-border bg-card/40 p-8 shadow-soft transition-all hover:shadow-lift hover:-translate-y-1">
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
        Price correct as of {formatDate(new Date(deal.createdAt))} - always worth checking current pricing before booking.
      </p>

      {/* Booking links - Flights section */}
      <div className="mt-6 border-t border-border pt-4">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Flights</h4>
        <div className="space-y-2">
          <a
            href={kiwiBuildUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full rounded-lg py-2 px-3 text-center text-sm font-semibold text-white transition-all hover:shadow-md hover:-translate-y-0.5"
            style={{ backgroundColor: "#8EE53F", color: "#000" }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
            onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
          >
            Kiwi.com
          </a>
          <a
            href={bookingFlightsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full rounded-lg py-2 px-3 text-center text-sm font-semibold text-white transition-all hover:shadow-md hover:-translate-y-0.5"
            style={{ backgroundColor: "#003580" }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#001d3d"}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#003580"}
          >
            Booking.com
          </a>

          {partnerDomain && (
            <a
              href={deal.directAirlineUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-lg bg-coral text-coral-foreground py-2 px-3 text-center text-sm font-semibold transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              {partnerDomain}
            </a>
          )}
        </div>
      </div>

      {/* Hotels section */}
      <div className="mt-4">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Hotels</h4>
        <a
          href={bookingHotelsUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full rounded-lg py-2 px-3 text-center text-sm font-semibold text-white transition-all hover:shadow-md hover:-translate-y-0.5"
          style={{ backgroundColor: "#003580" }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#001d3d"}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "#003580"}
        >
          Booking.com
        </a>
      </div>

      {/* Affiliate disclosure - small print at bottom */}
      <p className="mt-4 text-xs text-muted-foreground/70">
        Kiwi and Booking.com are affiliates of Birdie. We get a small cut if you book through them, which helps keep Birdie running.
      </p>
    </div>
  );
}
