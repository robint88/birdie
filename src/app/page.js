import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Button from "@/components/ui/Button";
import { BirdieHero } from "@/components/birdie-hero";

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
    <main className="min-h-dvh bg-background">
      <BirdieHero />

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 pt-12 pb-24">
        <h2 className="font-display text-center text-2xl font-bold text-foreground md:text-3xl">
          Three steps, then forget about it
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const bgColors = ["bg-sky/5", "bg-coral/5", "bg-land/5"];
            const bgColor = bgColors[i % 3];
            return (
              <div
                key={step.title}
                className={`rounded-card border border-border ${bgColor} p-7 shadow-soft transition-transform hover:-translate-y-1 hover:rotate-1`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky/20 font-bold text-sky">
                  {i + 1}
                </div>
                <h3 className="mt-5 text-lg font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Common questions */}
      <section className="mx-auto max-w-4xl px-6 pb-24">
        <h2 className="font-display text-center text-2xl font-bold text-foreground md:text-3xl">
          A few things people ask
        </h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {FAQS.map((item, i) => {
            const bgColors = ["bg-sky/5", "bg-coral/5", "bg-land/5"];
            const bgColor = bgColors[i % 3];
            return (
              <div
                key={item.q}
                className={`rounded-card border border-border ${bgColor} p-6 shadow-soft`}
              >
                <h3 className="font-semibold text-foreground">{item.q}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{item.a}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <div className="rounded-card bg-sky px-8 py-16 text-center shadow-lift">
          <h2 className="font-display text-3xl font-bold md:text-4xl text-primary-foreground">
            Where do you want to go?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-primary-foreground">
            Set up your first watch in under a minute. No card, no booking - just
            a heads-up when the price is right.
          </p>
          <div className="mt-8 flex justify-center">
            <SignedOut>
              <SignUpButton mode="modal">
                <button type="button" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 px-5 py-2.5 text-base bg-coral text-coral-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0">
                  Create a free watch
                </button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <Button href="/dashboard/new" size="lg">
                Create a watch
              </Button>
            </SignedIn>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Birdie's free to use, run by one person (me) covering the costs
            myself. If it finds you a good deal,{" "}
            <a
              href="https://buymeacoffee.com/getbirdie"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-sky underline decoration-sky/30 underline-offset-2 hover:text-primary"
            >
              a coffee's always appreciated
            </a>{" "}
          - but no pressure, just glad it's useful. ☕
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Birdie · Flight price alerts · Made for wanderers
          </p>
        </div>
      </footer>
    </main>
  );
}
