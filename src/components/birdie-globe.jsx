function Bird({ className }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {/* body */}
      <path
        d="M6 18c0-5 4-9 9-9 3 0 5 1 7 3l4-1-2 4c.6 1.2 1 2.6 1 4 0 5-4 8-9 8-6 0-10-4-10-9Z"
        className="fill-coral"
      />
      {/* wing */}
      <path
        d="M11 16c3 0 6 1 8 4-1 2-3 3-6 3-3 0-5-2-5-4 0-2 1-3 3-3Z"
        className="fill-coral-foreground/40"
      />
      {/* belly */}
      <circle cx="14" cy="20" r="4" className="fill-cream/70" />
      {/* eye */}
      <circle cx="20" cy="14" r="1.4" className="fill-foreground" />
      {/* beak */}
      <path d="M26 14l4 1-4 2z" className="fill-sky" />
    </svg>
  );
}

function Plane({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M21.5 3.5 2.8 10.2c-.9.3-.9 1.6.1 1.9l6.6 1.9 1.9 6.6c.3 1 1.6 1 1.9.1L21.5 3.5Z"
        className="fill-sky"
      />
      <path
        d="M21.5 3.5 11.5 14.1l1.9 6.6c.3 1 1.6 1 1.9.1L21.5 3.5Z"
        className="fill-cream/50"
      />
    </svg>
  );
}

export function BirdieGlobe({ className }) {
  return (
    <div className={className}>
      <div className="relative aspect-square">
        {/* orbit ring guides */}
        <div
          aria-hidden="true"
          className="absolute inset-[6%] rounded-full border-2 border-dashed border-foreground/10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-[-4%] rounded-full border-2 border-dashed border-coral/20"
        />

        {/* the globe */}
        <div className="absolute inset-[14%] overflow-hidden rounded-full bg-ocean shadow-[0_18px_40px_-12px] shadow-sky/50 ring-8 ring-cream">
          {/* spinning continents (recognizable earth landmasses) */}
          <div className="animate-birdie-spin-slow absolute inset-0">
            <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
              <g className="fill-land">
                {/* North America */}
                <path d="M40 44c8-8 26-9 30-2 3 5-2 10 3 15 4 4 1 11-4 12-7 2-10-4-16-3-7 1-11-5-13-11-2-7-4-4 0-11Z" />
                {/* South America */}
                <path d="M62 96c9-3 15 3 15 12 1 10-4 16-3 25 0 6-6 9-10 5-4-5-2-12-5-18-3-7-8-11-6-18 1-5 4-5 9-6Z" />
                {/* Africa */}
                <path d="M104 78c10-3 20 2 21 12 1 8-3 12-2 20 1 8-7 13-12 8-5-6-3-13-6-20-3-8-9-10-8-17 1-5 3-2 7-3Z" />
                {/* Europe */}
                <path d="M100 50c7-3 15 0 16 6 1 5-4 7-8 6-5-1-6 3-10 2-4-2-4-7-2-10 1-3 1-2 4-4Z" />
                {/* Asia */}
                <path d="M128 42c14-5 30-2 34 7 3 8-5 12-4 20 1 7-8 9-13 5-6-5-3-12-9-16-6-5-14-3-16-11-1-6 2-3 8-4Z" />
                {/* Australia */}
                <path d="M150 118c9-4 19 1 20 9 1 7-6 11-13 9-7-1-13-6-12-13 0-5 2-3 5-5Z" />
              </g>
            </svg>
          </div>
          {/* soft spherical shading */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_32%_28%,var(--cream)/35%,transparent_45%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-gradient-to-br from-transparent via-transparent to-foreground/20"
          />
        </div>

        {/* orbiting plane (outermost dotted line, counter-clockwise) */}
        <div className="animate-birdie-orbit-rev absolute inset-[-4%]">
          <div className="animate-birdie-orbit-rev-icon absolute left-1/2 top-[-2%] -translate-x-1/2 rounded-2xl border border-sky/20 bg-cream p-2 shadow-md">
            <Plane className="h-6 w-6 rotate-90" />
          </div>
        </div>

        {/* orbiting price card: London → Seoul £309 */}
        <div className="animate-birdie-orbit-rev absolute inset-[4%]">
          <div className="animate-birdie-orbit-rev-icon absolute right-[-4%] top-1/2 -translate-y-1/2 rounded-2xl border border-coral/20 bg-card px-3.5 py-3 shadow-md -rotate-12">
            <div className="leading-tight flex items-center gap-1.5">
              <span className="text-sm">✈️</span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">LHR → ICN</p>
                <p className="font-display text-sm font-bold text-foreground">£309</p>
              </div>
            </div>
          </div>
        </div>

        {/* orbiting price card: Birmingham → Barcelona £27 */}
        <div className="animate-birdie-orbit absolute inset-[6%]">
          <div className="animate-birdie-orbit-icon absolute left-[-6%] top-1/2 -translate-y-1/2 rounded-2xl border border-sky/20 bg-card px-3.5 py-3 shadow-md rotate-6">
            <div className="leading-tight flex items-center gap-1.5">
              <span className="text-sm">✈️</span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">BHX → BCN</p>
                <p className="font-display text-sm font-bold text-foreground">£27</p>
              </div>
            </div>
          </div>
        </div>

        {/* orbiting price card: Manchester → Tokyo £430 */}
        <div className="animate-birdie-orbit-slow absolute inset-[3%]">
          <div className="animate-birdie-orbit-slow-icon absolute top-[-3%] left-1/2 -translate-x-1/2 rounded-2xl border border-coral/20 bg-card px-3.5 py-3 shadow-md -rotate-6">
            <div className="leading-tight flex items-center gap-1.5">
              <span className="text-sm">✈️</span>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">MAN → NRT</p>
                <p className="font-display text-sm font-bold text-foreground">£430</p>
              </div>
            </div>
          </div>
        </div>

        {/* orbiting bird (slower orbit) */}
        <div className="animate-birdie-orbit-slow absolute inset-[2%]">
          <div className="animate-birdie-orbit-slow-icon absolute bottom-[-2%] left-1/2 -translate-x-1/2 rounded-2xl border border-coral/20 bg-cream p-2 shadow-md">
            <Bird className="h-5 w-5 -scale-x-100" />
          </div>
        </div>
      </div>
    </div>
  );
}
