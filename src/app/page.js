import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Button from "@/components/ui/Button";
import { BirdieHero } from "@/components/birdie-hero";

const STEPS = [
  {
    title: "Tell Birdie your trip",
    body: "Where from, where to, roughly when, and the top price you're willing to pay. Give us the goods, we'll take it from there.",
  },
  {
    title: "Birdie does the boring bit",
    body: "Every single day, we check the cheapest flight prices for your dates so you don't have to keep refreshing tabs like it's a part-time job.",
  },
  {
    title: "You get the nudge",
    body: "The second a price drops under your number, we'll email you. No faff, no fine print, just the dates and the price.",
  },
];

const FAQS = [
  {
    q: "Is Birdie free?",
    a: "Yes, while we're just getting started. No card, no catch.",
  },
  {
    q: "Do I have to book through Birdie?",
    a: "Nope, but we make it easy if you want to. Each alert comes with a direct link to search that route on Kiwi.com, no extra cost to you, and it helps keep Birdie running if you do.",
  },
  {
    q: "Why not just check Google Flights myself?",
    a: "You could, if you enjoy checking the same search every day for weeks. Birdie's a flight price alert built for people who don't. Set your price once, forget about it, we'll shout when it's time.",
  },
  {
    q: "Isn't this just another deals newsletter?",
    a: "Not quite. Those blast you with whatever's cheap that week, wherever it's going. Birdie only ever watches the exact cheap flights you actually asked for, on the dates you actually want to go.",
  },
  {
    q: "Will you spam me?",
    a: "Never. We'll only ever email you when there's something worth saying, whether that's a genuine price match or a quick fortnightly nudge on how your watch is getting on. No daily digests, no 'deals you might like' nonsense.",
  },
  {
    q: "Can I watch more than one trip?",
    a: "Go for it.",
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
