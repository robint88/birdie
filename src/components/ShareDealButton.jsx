"use client";

import { useState } from "react";
import { formatMoney } from "@/lib/format";

export default function ShareDealButton({ departure, destination, price, currency }) {
  const [sharing, setSharing] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const [copied, setCopied] = useState(false);

  const sharableText = `I found a flight from ${departure} to ${destination} for ${formatMoney(price, currency)} on Birdie! 🐦`;
  const shareUrl = "https://getbirdie.uk";

  const handleShare = async () => {
    setSharing(true);

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Found a great deal on Birdie!",
          text: sharableText,
          url: shareUrl,
        });
        setSharing(false);
        return;
      }

      // Fallback for desktop/unsupported browsers
      setShowFallback(true);
    } catch (err) {
      // If share fails, show fallback (but not if user cancelled)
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

  return (
    <div>
      <button
        onClick={handleShare}
        disabled={sharing}
        className="inline-flex items-center gap-2 rounded-full bg-land px-4 py-2 text-sm font-semibold text-white shadow-soft hover:shadow-lift hover:bg-land-dark hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed active:translate-y-0"
      >
        {sharing ? "Sharing..." : "Share this deal"}
        {!sharing && <span>🐦</span>}
      </button>

      {showFallback && (
        <div className="mt-3 p-3 rounded-card bg-sky-50 border border-sky-100 space-y-3">
          <p className="text-sm text-ink-soft font-medium">Share this deal:</p>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopyLink}
              className="text-sm font-medium px-3 py-2 rounded-full bg-white border border-sky-100 hover:bg-sky-50 transition-colors"
            >
              {copied ? "✓ Copied!" : "Copy link"}
            </button>

            <button
              onClick={() => setShowFallback(false)}
              className="text-sm font-medium px-3 py-2 rounded-full text-ink-soft hover:text-ink transition-colors"
            >
              ✕
            </button>
          </div>

          <p className="text-xs text-ink-soft">
            {sharableText}
          </p>
        </div>
      )}
    </div>
  );
}
