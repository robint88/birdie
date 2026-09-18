"use client";

import { useEffect } from "react";

// value/currency come from the completed Stripe Checkout Session, so promo codes
// (or none) are reported at what the customer actually paid. If the session
// couldn't be read they're null, and the conversion still counts, just without a value.
//
// eventId is the Checkout Session id. Meta's eventID dedup is documented for
// Pixel + Conversions API pairs, so we also remember fired sessions locally:
// refreshing the success page must not send a second Subscribe.
export default function MetaPixelSubscribe({ value, currency, eventId }) {
  useEffect(() => {
    if (typeof window === "undefined" || !window.fbq) return;

    const firedKey = eventId ? `birdie-subscribe-fired:${eventId}` : null;
    try {
      if (firedKey && localStorage.getItem(firedKey)) return;
    } catch {}

    const params = value != null && currency ? { value, currency } : {};
    if (eventId) {
      window.fbq("track", "Subscribe", params, { eventID: eventId });
    } else {
      window.fbq("track", "Subscribe", params);
    }

    try {
      if (firedKey) localStorage.setItem(firedKey, "1");
    } catch {}
  }, [value, currency, eventId]);

  return null;
}
