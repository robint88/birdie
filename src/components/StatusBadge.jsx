const STYLES = {
  active: { label: "Watching", className: "bg-sky-100 text-sky-700" },
  paused: { label: "Paused", className: "bg-cream-deep text-ink-soft" },
  alerted: { label: "Price found!", className: "bg-coral/15 text-coral-dark" },
  expired: { label: "Expired", className: "bg-ink/5 text-ink-soft" },
};

export default function StatusBadge({ status }) {
  const s = STYLES[status] ?? STYLES.active;
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${s.className}`}
    >
      {s.label}
    </span>
  );
}
