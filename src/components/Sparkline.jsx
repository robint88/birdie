// Tiny inline-SVG sparkline — a single thin line, no axes/labels. For the admin
// house-routes list. `values` are numbers in chronological order (e.g. pence);
// renders a dash when there aren't enough points to draw a line.
export default function Sparkline({ values, width = 96, height = 24 }) {
  const pts = (values ?? []).filter((v) => typeof v === "number");
  if (pts.length < 2) {
    return <span className="text-xs text-ink-soft">—</span>;
  }

  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const stepX = width / (pts.length - 1);
  const points = pts
    .map((v, i) => {
      const x = i * stepX;
      const y = height - ((v - min) / span) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--color-sky-500)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
