import Link from "next/link";
import { SignUpButton, SignedIn, SignedOut } from "@clerk/nextjs";
import Button from "@/components/ui/Button";
import { BirdieHero } from "@/components/birdie-hero";
import { isSeptemberOfferLive } from "@/lib/promo";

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
    q: "Do I have to book through Birdie?",
    a: "Nope, but we make it easy if you want to. Each alert comes with a direct link to search that route on Kiwi.com, no extra cost to you, and it helps keep Birdie running if you do.",
  },
  {
    q: "Why not just check Google Flights myself?",
    a: "You could, if you enjoy checking the same search every day for weeks. Birdie's a flight price alert built for people who don't. Set your price once, forget about it, we'll shout when it's time.",
  },
  {
    q: "Isn't this just another deals newsletter?",
    a: "Not quite. Those blast you with whatever's cheap that week, wherever it's going. Birdie only ever watches your route, your dates, and your budget, nothing else, nothing broadcast.",
  },
  {
    q: "Will you spam me?",
    a: "Never. We'll only ever email you when there's something worth saying, whether that's a genuine price match or a quick fortnightly nudge on how your watch is getting on. No daily digests, no 'deals you might like' nonsense.",
  },
  {
    q: "Can I watch more than one trip?",
    a: "Go for it.",
  },
  {
    q: "How often does Birdie check prices?",
    a: "Multiple times a day, every day, for as long as the watch is active.",
  },
  {
    q: "Does Birdie only work for UK routes?",
    a: "Nope. You can watch flights from anywhere, London, New York, Tokyo... anywhere. Give us your departure city and we'll check it.",
  },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-background">
      <BirdieHero />

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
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
                className={`rounded-card border border-border ${bgColor} p-8 shadow-soft transition-all hover:shadow-lift hover:-translate-y-1 hover:rotate-1`}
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

      {/* Deals CTA - swapped colors */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="rounded-card bg-coral px-8 py-16 text-center shadow-lift">
          <h2 className="font-display text-3xl font-bold md:text-4xl text-coral-foreground">
            Check out some of the latest deals we've found!
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-coral-foreground">
            Browse handpicked flight deals updated regularly. Sign up to unlock deals exclusive to subscribers.
          </p>
          <div className="mt-8 flex justify-center">
            <Link href="/deals" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 px-5 py-2.5 text-base bg-sky text-white shadow hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0">
              View all deals
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <h2 className="font-display text-center text-2xl font-bold text-foreground md:text-3xl">
          Simple pricing
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {/* Monthly */}
          <div className="rounded-card border border-sky/30 bg-sky/5 ring-2 ring-sky/20 p-8 shadow-soft transition-all hover:shadow-lift">
            <h3 className="text-2xl font-bold text-foreground font-fredoka">Monthly</h3>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-foreground font-fredoka">
                £4.99
              </span>
              <span className="text-sm text-muted-foreground">per month</span>
            </div>
            {isSeptemberOfferLive() && (
              <div className="mt-3 inline-flex rounded-full bg-coral/20 px-3 py-1.5 text-xs font-semibold text-coral">
                £1 for your first month, throughout September - use code SOCIAL1
              </div>
            )}
            <Link href="/subscribe" className="mt-6 block w-full rounded-xl font-semibold px-5 py-2.5 text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 text-center">
              Get started
            </Link>
            <div className="mt-8 space-y-3 border-t border-border pt-6">
              <div className="flex gap-3">
                <span className="text-sky">✓</span>
                <span className="text-foreground">Unlimited flight watches</span>
              </div>
              <div className="flex gap-3">
                <span className="text-sky">✓</span>
                <span className="text-foreground">Daily price checks</span>
              </div>
              <div className="flex gap-3">
                <span className="text-sky">✓</span>
                <span className="text-foreground">Email alerts</span>
              </div>
              <div className="flex gap-3">
                <span className="text-sky">✓</span>
                <span className="text-foreground">Access to exclusive deals</span>
              </div>
            </div>
          </div>

          {/* Annual */}
          <div className="rounded-card border border-coral/30 bg-coral/5 ring-2 ring-coral/20 p-8 shadow-soft transition-all hover:shadow-lift">
            <h3 className="text-2xl font-bold text-foreground font-fredoka">Annual</h3>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-foreground font-fredoka">
                £50
              </span>
              <span className="text-sm text-muted-foreground">per year</span>
            </div>
            <Link href="/subscribe" className="mt-6 block w-full rounded-xl font-semibold px-5 py-2.5 text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 bg-coral text-coral-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 text-center">
              Get started
            </Link>
            <div className="mt-8 space-y-3 border-t border-border pt-6">
              <div className="flex gap-3">
                <span className="text-coral">✓</span>
                <span className="text-foreground">Unlimited flight watches</span>
              </div>
              <div className="flex gap-3">
                <span className="text-coral">✓</span>
                <span className="text-foreground">Daily price checks</span>
              </div>
              <div className="flex gap-3">
                <span className="text-coral">✓</span>
                <span className="text-foreground">Email alerts</span>
              </div>
              <div className="flex gap-3">
                <span className="text-coral">✓</span>
                <span className="text-foreground">Access to exclusive deals</span>
              </div>
              <div className="flex gap-3">
                <span className="text-coral">✓</span>
                <span className="text-foreground">2 months free vs monthly</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Common questions */}
      <section className="mx-auto max-w-4xl px-6 py-24">
        <h2 className="font-display text-center text-2xl font-bold text-foreground md:text-3xl">
          A few things people ask
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {FAQS.map((item, i) => {
            const bgColors = ["bg-sky/5", "bg-coral/5", "bg-land/5"];
            const bgColor = bgColors[i % 3];
            return (
              <div
                key={item.q}
                className={`rounded-card border border-border ${bgColor} p-8 shadow-soft transition-all hover:shadow-lift`}
              >
                <h3 className="font-semibold text-foreground">{item.q}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{item.a}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="rounded-card bg-sky px-8 py-16 text-center shadow-lift">
          <h2 className="font-display text-3xl font-bold md:text-4xl text-primary-foreground">
            Where do you want to go?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-primary-foreground">
            £4.99/month or £50/year. Set up your first watch in under a minute,
            and get a heads-up the second prices drop.
          </p>
          <div className="mt-8 flex justify-center">
            <SignedOut>
              <SignUpButton fallbackRedirectUrl="/subscribe" mode="modal">
                <button type="button" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 px-5 py-2.5 text-base bg-coral text-coral-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0">
                  Create a watch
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
            Birdie is run by one person. Your subscription helps keep the
            service running and keeps me doing this full-time. Thanks for being here.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Birdie · Flight price alerts · Made for wanderers
          </p>
          <p className="mt-4 flex justify-center gap-6">
            <a
              href="mailto:hello@getbirdie.uk"
              className="text-sm font-medium font-fredoka text-sky underline decoration-sky/30 underline-offset-2 hover:text-sky/80"
            >
              Contact
            </a>
            <a
              href="/terms"
              className="text-sm text-muted-foreground underline decoration-muted-foreground/30 underline-offset-2 hover:text-foreground"
            >
              Terms
            </a>
            <a
              href="/privacy"
              className="text-sm text-muted-foreground underline decoration-muted-foreground/30 underline-offset-2 hover:text-foreground"
            >
              Privacy
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}
