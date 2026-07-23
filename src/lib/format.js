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

export function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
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
