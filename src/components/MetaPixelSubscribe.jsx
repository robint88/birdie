"use client";

import { useEffect } from "react";

// value/currency come from the completed Stripe Checkout Session, so promo codes
// (or none) are reported at what the customer actually paid. If the session
// couldn't be read they're null, and the conversion still counts, just without a value.
export default function MetaPixelSubscribe({ value, currency }) {
  useEffect(() => {
    if (typeof window === "undefined" || !window.fbq) return;
    if (value != null && currency) {
      window.fbq("track", "Subscribe", { value, currency });
    } else {
      window.fbq("track", "Subscribe");
    }
  }, [value, currency]);

  return null;
}
