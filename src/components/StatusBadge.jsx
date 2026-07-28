const STYLES = {
  active: { label: "Watching", className: "bg-sky-100 text-sky-700" },
  paused: { label: "Paused", className: "bg-cream-deep text-ink-soft" },
  alerted: { label: "Price found!", className: "bg-coral/15 text-coral-dark" },
  expired: { label: "Expired", className: "bg-ink/5 text-ink-soft" },
};

const PAUSE_REASON_LABELS = {
  "no-flights": "Paused - no flights found",
};

export default function StatusBadge({ status, pauseReason }) {
  if (status === "paused" && pauseReason && PAUSE_REASON_LABELS[pauseReason]) {
    const label = PAUSE_REASON_LABELS[pauseReason];
    const s = STYLES.paused;
    return (
      <span
        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${s.className}`}
      >
        {label}
      </span>
    );
  }

  const s = STYLES[status] ?? STYLES.active;
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${s.className}`}
    >
      {s.label}
    </span>
  );
}
