import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Nav from "@/components/Nav";
import Button from "@/components/ui/Button";
import { PaperPlane } from "@/components/Logo";

const STEPS = [
  {
    title: "Tell Birdie your trip",
    body: "Where from, where to, roughly when — with a few flexible days either side — and the most you'd happily pay.",
  },
  {
    title: "Birdie watches, daily",
    body: "Every day we sweep the whole date range for the cheapest fare, so you don't have to keep refreshing tabs.",
  },
  {
    title: "You get the nudge",
    body: "The moment a fare slips under your target, a friendly email lands with the dates and price. That's it.",
  },
];

export default function Home() {
  return (
    <main className="bg-sky-wash min-h-dvh">
      <Nav />

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pt-10 pb-24 md:pt-20">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 text-sm font-medium text-sky-700 shadow-soft">
              🐦 Flight price alerts, minus the faff
            </span>
            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-ink md:text-6xl">
              Name your price.
              <br />
              We'll watch the sky.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-soft">
              Pick a destination, a rough window, and a budget. Birdie checks
              fares every day and emails you the second they drop below your
              target.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <SignedOut>
                <SignUpButton mode="modal">
                  <Button size="lg">Start watching — it's free</Button>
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
                  d="M60 300 C 150 120, 260 120, 350 90"
                  fill="none"
                  stroke="white"
                  strokeWidth="3"
                  strokeDasharray="6 10"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </svg>
              <PaperPlane className="animate-float absolute right-8 top-10 h-16 w-16 drop-shadow-lg" />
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
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              className="rounded-card border border-sky-50 bg-white p-7 shadow-soft"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-100 font-bold text-sky-600">
                {i + 1}
              </div>
              <h3 className="mt-5 text-lg font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <div className="rounded-card bg-gradient-to-br from-sky-500 to-sky-600 px-8 py-16 text-center shadow-lift">
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Where do you want to go?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-sky-50">
            Set up your first watch in under a minute. No card, no booking — just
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
        <div className="mx-auto max-w-6xl px-6 text-center text-sm text-ink-soft">
          Birdie · flight price alerts · made for wanderers
        </div>
      </footer>
    </main>
  );
}
