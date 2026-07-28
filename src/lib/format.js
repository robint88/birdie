// Money is stored in pence (integers) throughout the app. These helpers are the
// single place we convert to/from human-facing values, so we never do float
// maths on prices elsewhere.

export function penceToPounds(pence) {
  return (pence ?? 0) / 100;
}

export function poundsToPence(pounds) {
  return Math.round(Number(pounds) * 100);
}

export function formatMoney(pence, currency = "GBP") {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(penceToPounds(pence));
}

// Dates are always formatted in UTC - never in the runtime's local timezone.
//
// Why: the values we display are *calendar dates*, not instants. Watch windows
// are stored at UTC midnight (the date the user picked), and flight departure
// dates come from the search as the origin-local day. If we let Intl use the
// ambient timezone, the *same* value would render as a different calendar day
// depending on where the code runs - e.g. `2026-07-28T23:00:00Z` shows as
// "28 Jul" on a UTC server but "29 Jul" in a UK browser during BST. Pinning to
// UTC makes the displayed day deterministic and matches how the dates are
// stored, so the user always sees the intended date.
export function formatDate(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

// Flight departure/arrival clock time, e.g. "09:15". Duffel times are
// origin-local naive strings; formatting in UTC preserves the wall-clock time
// (see buildFlightDetails in duffel.js). No zone suffix - it's a local time.
export function formatTime(value) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}

// Turn an ISO-8601 duration ("PT12H30M") into "12h 30m". Returns "" if unparsable.
export function formatDuration(iso) {
  if (!iso || typeof iso !== "string") return "";
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?$/);
  if (!m) return "";
  const hours = Number(m[1] || 0);
  const mins = Number(m[2] || 0);
  const parts = [];
  if (hours) parts.push(`${hours}h`);
  if (mins) parts.push(`${mins}m`);
  return parts.join(" ") || "0m";
}

// Used for true instants (e.g. when an alert email was sent). Also pinned to
// UTC for a stable, unambiguous render; the "UTC" suffix makes the zone explicit.
export function formatDateTime(value) {
  if (!value) return "Never";
  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
  return `${formatted} UTC`;
}

// "2 hours ago" style relative time for last-checked labels.
export function timeAgo(value) {
  if (!value) return "not yet";
  const diffMs = Date.now() - new Date(value).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
