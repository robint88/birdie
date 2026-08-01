"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";

export default function ShareDealButton({ departure, destination, price, currency, watchId }) {
  const [sharing, setSharing] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const [copied, setCopied] = useState(false);

  const sharableText = `I found a flight from ${departure} to ${destination} for ${formatMoney(price, currency)} on Birdie! 🐦`;
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/dashboard/watch/${watchId}`;
  const cardUrl = `/api/deals/share-card?from=${encodeURIComponent(departure)}&to=${encodeURIComponent(destination)}&price=${formatMoney(price, currency)}&currency=${currency}`;

  const handleShare = async () => {
    setSharing(true);

    try {
      // Try Web Share API first (mobile devices)
      if (navigator.share) {
        // Fetch the SVG as an image blob
        const response = await fetch(cardUrl);
        const blob = await response.blob();
        const file = new File([blob], "birdie-deal.svg", { type: "image/svg+xml" });

        await navigator.share({
          title: "Found a great deal on Birdie!",
          text: sharableText,
          files: [file],
          url: shareUrl,
        });

        setSharing(false);
        return;
      }

      // Fallback for desktop/unsupported browsers
      setShowFallback(true);
    } catch (err) {
      // If share fails, show fallback
      if (err.name !== "AbortError") {
        setShowFallback(true);
      }
    }

    setSharing(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadImage = async () => {
    const response = await fetch(cardUrl);
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `birdie-deal-${departure}-${destination}.svg`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div>
      <button
        onClick={handleShare}
        disabled={sharing}
        className="inline-flex items-center gap-2 rounded-full bg-coral px-4 py-2 text-sm font-semibold text-white hover:bg-coral-dark transition-colors disabled:opacity-60"
      >
        {sharing ? "Preparing..." : "Share this deal"}
        {!sharing && <span>🐦</span>}
      </button>

      {showFallback && (
        <div className="mt-3 p-3 rounded-card bg-sky-50 border border-sky-100 space-y-3">
          <p className="text-sm text-ink-soft">Choose how to share:</p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopyLink}
              className="text-sm font-medium px-3 py-2 rounded-full bg-white border border-sky-100 hover:bg-sky-50 transition-colors"
            >
              {copied ? "✓ Copied!" : "Copy link"}
            </button>

            <button
              onClick={handleDownloadImage}
              className="text-sm font-medium px-3 py-2 rounded-full bg-white border border-sky-100 hover:bg-sky-50 transition-colors"
            >
              Download card
            </button>

            <button
              onClick={() => setShowFallback(false)}
              className="text-sm font-medium px-3 py-2 rounded-full bg-white border border-sky-100 hover:bg-sky-50 transition-colors"
            >
              Close
            </button>
          </div>

          <p className="text-xs text-ink-soft">
            Share the link on social media or download the card to share directly.
          </p>
        </div>
      )}
    </div>
  );
}
