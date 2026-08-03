"use client";

import { useEffect, useRef } from "react";

export default function KiwiSearchWidget({
  departureIata,
  destinationIata,
  departureDate,
  tripDurationDays,
}) {
  const containerRef = useRef(null);
  const scriptRef = useRef(null);

  useEffect(() => {
    if (!departureIata || !destinationIata || !departureDate) {
      return; // Skip if missing required data
    }

    // Clean up any previous script to force fresh widget load
    if (scriptRef.current) {
      scriptRef.current.remove();
      scriptRef.current = null;
    }

    // Build departure date in YYYY-MM-DD format
    const depDate = new Date(departureDate);
    const departure = depDate.toISOString().split("T")[0];

    // Build return date if applicable (tripDurationDays indicates return trip)
    let returnDate = null;
    if (tripDurationDays) {
      const retDate = new Date(depDate);
      retDate.setDate(retDate.getDate() + tripDurationDays);
      returnDate = retDate.toISOString().split("T")[0];
    }

    // Build the widget URL dynamically
    const params = new URLSearchParams({
      currency: "gbp",
      trs: "557966",
      shmarker: "759753",
      powered_by: "true",
      locale: "en",
      from_name: departureIata,
      to_name: destinationIata,
      departure,
      campaign_id: "111",
      promo_id: "4484",
    });

    // Add return date only if it exists
    if (returnDate) {
      params.append("return", returnDate);
    }

    // Add cache-buster to force fresh widget initialization (prevents Kiwi widget caching)
    params.append("_t", Date.now().toString());

    const src = `https://tpwgt.com/content?${params.toString()}`;

    // Create and append the script tag asynchronously
    if (containerRef.current) {
      const script = document.createElement("script");
      script.src = src;
      script.charset = "utf-8";
      script.async = true;
      script.defer = true;

      scriptRef.current = script;
      containerRef.current.appendChild(script);
    }

    // Cleanup: remove script when component unmounts or when params change
    return () => {
      if (scriptRef.current && containerRef.current) {
        containerRef.current.removeChild(scriptRef.current);
        scriptRef.current = null;
      }
    };
  }, [departureIata, destinationIata, departureDate, tripDurationDays]);

  return (
    <div className="mt-10">
      <h2 className="font-display text-xl font-semibold text-foreground">
        Book this route
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        Search real flights for this route on Kiwi.com. Using this costs you
        nothing extra - we earn a small commission if you book through this link.
      </p>
      <div
        ref={containerRef}
        className="rounded-card border border-border bg-card p-5"
      >
        {/* Widget will render here */}
      </div>
    </div>
  );
}
