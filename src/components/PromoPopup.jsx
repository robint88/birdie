"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedOut } from "@clerk/nextjs";

const DISMISS_KEY = "birdie-promo-social1-dismissed";
const SHOW_AFTER_MS = 4000;

// The offer runs "throughout September", so never show it outside that month.
function offerIsLive() {
  return new Date().getMonth() === 8;
}

function Popup() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!offerIsLive()) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY)) return;
    } catch {}
    const t = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(t);
  }, []);

  function dismiss() {
    setVisible(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  }

  // Pointless to advertise /subscribe while already on it.
  if (!visible || pathname?.startsWith("/subscribe")) return null;

  return (
    <aside
      aria-label="September offer"
      className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-[17rem] rounded-card border border-coral/25 bg-cream p-4 shadow-lift sm:max-w-xs sm:p-5 motion-safe:animate-[birdie-promo-in_300ms_ease-out]"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Close offer"
        className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-coral/10 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/50"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      <h2 className="pr-6 font-display text-base font-bold leading-snug sm:text-lg text-foreground">
        £1 for your first month, throughout September
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
        Use code <span className="font-semibold tracking-wide text-foreground">SOCIAL1</span> at checkout.
      </p>
      <Link
        href="/subscribe"
        onClick={dismiss}
        className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-coral px-4 py-2 sm:mt-4 sm:py-2.5 text-sm font-semibold text-coral-foreground shadow-soft transition-transform hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-coral/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
      >
        Claim the offer
      </Link>
    </aside>
  );
}

export default function PromoPopup() {
  return (
    <SignedOut>
      <Popup />
    </SignedOut>
  );
}
