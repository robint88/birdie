import { formatMoney, formatDate } from "@/lib/format";

// Lightweight price-history line chart — plain inline SVG, no charting library
// (the app doesn't use one, and this keeps it dependency-free). Single series
// (the watch's price over time) so no legend is needed; the section title names
// it. A dashed coral line marks the user's target; any check at or below target
// is drawn as a coral dot.
//
// `checks`: [{ pricePence, checkedAt }] in chronological order.
export default function PriceHistoryChart({ checks, maxPrice, currency = "GBP" }) {
  if (!checks || checks.length === 0) {
    return (
      <p className="text-sm text-ink-soft">
        No price history yet — it builds up as Birdie checks each day.
      </p>
    );
  }
  if (checks.length === 1) {
    const only = checks[0];
    return (
      <p className="text-sm text-ink-soft">
        Just one check so far ({formatMoney(only.pricePence, currency)} on{" "}
        {formatDate(only.checkedAt)}). The trend line appears once there are a
        couple more daily checks.
      </p>
    );
  }

  // Geometry (viewBox units; the SVG scales to its container width).
  const W = 640;
  const H = 220;
  const padL = 52;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotL = padL;
  const plotR = W - padR;
  const plotT = padT;
  const plotB = H - padB;

  const prices = checks.map((c) => c.pricePence);
  const times = checks.map((c) => new Date(c.checkedAt).getTime());

  // y-domain covers the prices AND the target line, with a little headroom.
  const yLo = Math.min(...prices, maxPrice);
  const yHi = Math.max(...prices, maxPrice);
  const pad = (yHi - yLo) * 0.1 || yHi * 0.1 || 100;
  const yMin = Math.max(0, yLo - pad);
  const yMax = yHi + pad;

  const tMin = Math.min(...times);
  const tMax = Math.max(...times);
  const tSpan = tMax - tMin || 1;

  const x = (t) => plotL + ((t - tMin) / tSpan) * (plotR - plotL);
  const y = (p) => plotB - ((p - yMin) / (yMax - yMin)) * (plotB - plotT);

  const points = checks.map((c, i) => ({
    cx: x(times[i]),
    cy: y(c.pricePence),
    price: c.pricePence,
    at: c.checkedAt,
    hit: c.pricePence <= maxPrice,
  }));
  const linePath = points.map((p) => `${p.cx.toFixed(1)},${p.cy.toFixed(1)}`).join(" ");

  const targetY = y(maxPrice);
  const cheapest = Math.min(...prices);
  const dearest = Math.max(...prices);

  const summary = `Price history: ${checks.length} checks from ${formatDate(
    checks[0].checkedAt
  )} to ${formatDate(checks[checks.length - 1].checkedAt)}, ranging ${formatMoney(
    cheapest,
    currency
  )} to ${formatMoney(dearest, currency)}. Target ${formatMoney(maxPrice, currency)}.`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={summary}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* recessive gridlines + y labels at min and max of the plotted range */}
      {[yMax, yMin].map((val) => (
        <g key={val}>
          <line
            x1={plotL}
            x2={plotR}
            y1={y(val)}
            y2={y(val)}
            stroke="var(--color-sky-100)"
            strokeWidth="1"
          />
          <text
            x={plotL - 8}
            y={y(val)}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize="11"
            fill="var(--color-ink-soft)"
          >
            {formatMoney(val, currency)}
          </text>
        </g>
      ))}

      {/* target price reference line */}
      <line
        x1={plotL}
        x2={plotR}
        y1={targetY}
        y2={targetY}
        stroke="var(--color-coral)"
        strokeWidth="1.5"
        strokeDasharray="5 5"
      />
      <text
        x={plotR}
        y={targetY - 5}
        textAnchor="end"
        fontSize="11"
        fontWeight="600"
        fill="var(--color-coral-dark)"
      >
        Target {formatMoney(maxPrice, currency)}
      </text>

      {/* price line */}
      <polyline
        points={linePath}
        fill="none"
        stroke="var(--color-sky-500)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* points — coral when at/below target (a "deal"), sky otherwise */}
      {points.map((p, i) => (
        <circle
          key={i}
          cx={p.cx}
          cy={p.cy}
          r="3.5"
          fill={p.hit ? "var(--color-coral)" : "var(--color-sky-500)"}
          stroke="white"
          strokeWidth="1.5"
        >
          <title>
            {formatMoney(p.price, currency)} · {formatDate(p.at)}
          </title>
        </circle>
      ))}

      {/* x labels: first and last dates */}
      <text
        x={plotL}
        y={H - 10}
        textAnchor="start"
        fontSize="11"
        fill="var(--color-ink-soft)"
      >
        {formatDate(checks[0].checkedAt)}
      </text>
      <text
        x={plotR}
        y={H - 10}
        textAnchor="end"
        fontSize="11"
        fill="var(--color-ink-soft)"
      >
        {formatDate(checks[checks.length - 1].checkedAt)}
      </text>
    </svg>
  );
}
