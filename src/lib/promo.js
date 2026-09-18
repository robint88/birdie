// SOCIAL1 (£1 first month) runs through September 2026 only. Judged on UK time:
// servers run on UTC, which would keep the offer up until 1am BST on 1 October.
const OFFER_MONTH = "2026-09";

export function isSeptemberOfferLive(now = new Date()) {
  // en-CA formats as YYYY-MM-DD
  const ukDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);
  return ukDate.startsWith(OFFER_MONTH);
}
