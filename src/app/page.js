import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Nav from "@/components/Nav";
import Button from "@/components/ui/Button";
import { PaperPlane } from "@/components/Logo";

const STEPS = [
  {
    title: "Tell Birdie your trip",
    body: "Where from, where to, roughly when - with a few flexible days either side - and the most you'd happily pay.",
  },
  {
    title: "Birdie watches, daily",
    body: "Every day we sweep the whole date range for the cheapest fare so you don't have to keep refreshing tabs.",
  },
  {
    title: "You get the nudge",
    body: "The moment a fare slips under your target, a friendly email lands with the dates and price. That's it.",
  },
];

const FAQS = [
  {
    q: "Is this free?",
    a: "Yes. Right now Birdie's completely free to use while we're getting started. No card needed. There's a \"buy me a coffee\" link in the footer if you ever fancy chipping in, but Birdie is free at this moment in time.",
  },
  {
    q: "Do I have to book through Birdie?",
    a: "Not at all. We'll email you the destination and price - you're free to book wherever you like. (Booking through Birdie directly is coming soon.)",
  },
  {
    q: "How is this different from just checking Google Flights myself?",
    a: "You'd have to remember to check, every day, for weeks. Birdie does that bit for you. Just set your price once, then forget about it until we email you.",
  },
  {
    q: "Isn't this just another deals newsletter?",
    a: "Not really - those send you whatever's cheap that week, wherever it happens to be going. Birdie only ever watches the exact trip you asked for.",
  },
  {
    q: "Will I get spammed?",
    a: "No. One alert per watch, only when the price is actually right. No daily digests, no \"deals you might like.\"",
  },
  {
    q: "Can I watch more than one trip?",
    a: "Yep! Set up as many watches as you like, each with its own destination, dates, and price.",
  },
  {
    q: "Which airlines does Birdie search?",
    a: "We search hundreds of airlines worldwide through our flight data partner. If a specific route shows no results, that's usually because live pricing data for that route/date combination hasn't been made available to us, not something on Birdie's end.",
  },
];

export default function Home() {
  return (
    <main className="bg-sky-wash min-h-dvh">
      <Nav />

      {/* Hero */}
      <section className="relative overflow-hidden px-6 pt-10 pb-24 md:pt-20">
        {/* whimsical sky: a soft sun and a few drifting clouds */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute right-[8%] top-10 h-20 w-20 rounded-full bg-sunny/60 blur-[1px]" />
          <Cloud className="animate-drift absolute left-[4%] top-24 h-10 w-24 text-white/80" />
          <Cloud
            className="animate-drift absolute right-[14%] top-40 h-8 w-20 text-white/70"
            style={{ animationDelay: "1.5s" }}
          />
          <Cloud
            className="animate-drift absolute left-[38%] top-8 h-6 w-16 text-white/60"
            style={{ animationDelay: "3s" }}
          />
        </div>

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 text-sm font-medium text-sky-700 shadow-soft">
              <span className="animate-wiggle">🐦</span> Flight price alerts, minus
              the faff
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight md:text-6xl" style={{ fontFamily: "var(--font-fredoka-one)", color: "var(--color-coral)" }}>
              Name your price.
              <br />
              Birdie keeps an eye in the sky.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Pick a destination, a rough window, and a budget. Birdie checks
              fares every day and emails you the second they drop below your
              target.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <SignedOut>
                <SignUpButton mode="modal">
                  <Button size="lg">Start watching - it's free</Button>
                </SignUpButton>
              </SignedOut>
              <SignedIn>
                <Button href="/dashboard" size="lg">
                  Go to your dashboard
                </Button>
              </SignedIn>
              <Link
                href="#how"
                className="text-sm font-semibold text-ink-soft hover:text-ink"
              >
                How it works ↓
              </Link>
            </div>
          </div>

          {/* Airy illustration: a plane arcing over a soft globe */}
          <div className="relative flex justify-center">
            <div className="relative aspect-square w-full max-w-md">
              <div className="absolute inset-6 rounded-full bg-gradient-to-br from-sky-200 to-sky-400 shadow-lift" />
              <div className="absolute inset-6 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.55),transparent_45%)]" />
              <svg
                viewBox="0 0 400 400"
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <path
                  className="flight-dash"
                  d="M60 300 C 150 120, 260 120, 350 90"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              </svg>
              <PaperPlane className="animate-float absolute right-8 top-10 h-16 w-16 drop-shadow-lg" />
              <span
                className="animate-bob absolute bottom-12 left-6 text-3xl"
                style={{ animationDelay: "0.8s" }}
                aria-hidden
              >
                🐦
              </span>

              {/* playful floating fares */}
              <PriceTag city="Lisbon" price="£39" className="left-0 top-6" />
              <PriceTag
                city="Tokyo"
                price="£520"
                className="bottom-16 right-2"
                style={{ animationDelay: "1.2s" }}
              />
              <PriceTag
                city="Reykjavík"
                price="£63"
                className="bottom-1/3 -left-2"
                style={{ animationDelay: "2.1s" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 pb-24">
        <h2 className="text-center text-2xl font-bold text-ink md:text-3xl">
          Three steps, then forget about it
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const bgColors = ["bg-blue-50", "bg-coral/5", "bg-green-50"];
            const bgColor = bgColors[i % 3];
            return (
              <div
                key={step.title}
                className={`rounded-card border border-sky-50 ${bgColor} p-7 shadow-soft transition-transform hover:-translate-y-1 hover:rotate-1`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-600">
                  {i + 1}
                </div>
                <h3 className="mt-5 text-lg font-semibold text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{step.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Common questions */}
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <h2 className="text-center text-2xl font-bold text-ink md:text-3xl">
          A few things people ask
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {FAQS.map((item, i) => {
            const bgColors = ["bg-blue-50", "bg-coral/5", "bg-green-50"];
            const bgColor = bgColors[i % 3];
            return (
              <div
                key={item.q}
                className={`rounded-card border border-sky-50 ${bgColor} p-6 shadow-soft`}
              >
                <h3 className="font-semibold text-ink">{item.q}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{item.a}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <div className="rounded-card bg-sky-300 px-8 py-16 text-center shadow-lift">
          <h2 className="text-3xl font-bold md:text-4xl" style={{ color: "var(--color-cream)" }}>
            Where do you want to go?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg" style={{ color: "var(--color-cream)" }}>
            Set up your first watch in under a minute. No card, no booking - just
            a heads-up when the price is right.
          </p>
          <div className="mt-8 flex justify-center">
            <SignedOut>
              <SignUpButton mode="modal">
                <Button size="lg" variant="primary">
                  Create a free watch
                </Button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <Button href="/dashboard/new" size="lg" variant="primary">
                Create a watch
              </Button>
            </SignedIn>
          </div>
        </div>
      </section>

      <footer className="border-t border-sky-100 py-8">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <p className="text-sm leading-relaxed text-ink-soft">
            Birdie's free to use, run by one person (me) covering the costs
            myself. If it finds you a good deal,{" "}
            <a
              href="https://buymeacoffee.com/getbirdie"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky-600 underline decoration-sky-200 underline-offset-2 hover:text-sky-700"
            >
              a coffee's always appreciated
            </a>{" "}
          - but no pressure, just glad it's useful. ☕
          </p>
          <p className="mt-4 text-sm text-ink-soft">
            Birdie · Flight price alerts · Made for wanderers
          </p>
        </div>
      </footer>
    </main>
  );
}

// A soft, cartoonish cloud silhouette. Colour comes from `text-*` (currentColor).
function Cloud({ className = "", style }) {
  return (
    <svg
      viewBox="0 0 64 32"
      fill="currentColor"
      style={style}
      className={className}
      aria-hidden="true"
    >
      <path d="M18 28a11 11 0 0 1 .8-21.9A13 13 0 0 1 44 9.5a9 9 0 0 1 2 17.8V28H18Z" />
    </svg>
  );
}

// A little floating "fare" pill that bobs near the globe.
function PriceTag({ city, price, className = "", style }) {
  return (
    <div
      style={style}
      className={`animate-bob absolute flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold shadow-soft ${className}`}
    >
      <span className="text-ink">{city}</span>
      <span className="text-coral-dark">{price}</span>
    </div>
  );
}
