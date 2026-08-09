"use client";

import { useEffect } from "react";

export default function MetaPixelSubscribe() {
  useEffect(() => {
    // Fire the Subscribe event with £3 value (first month promo)
    if (typeof window !== "undefined" && window.fbq) {
      window.fbq("track", "Subscribe", { value: 3.0, currency: "GBP" });
    }
  }, []);

  return null;
}
