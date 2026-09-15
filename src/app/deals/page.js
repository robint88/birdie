import Link from "next/link";
import { SignUpButton } from "@clerk/nextjs";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import Nav from "@/components/Nav";
import DealCard from "@/components/DealCard";

export const metadata = {
  title: "Featured Deals - Birdie",
  description: "Flight deals curated by Birdie",
};

export default async function DealsPage() {
  const user = await getOrCreateUser();
  const isSignedIn = !!user;
  const isSubscriberOrGrandfathered = user?.isSubscribed || user?.isGrandfathered;

  let query = { where: { isActive: true } };

  if (isSignedIn && isSubscriberOrGrandfathered) {
    // Subscribed/grandfathered users see all active deals
    query.orderBy = { createdAt: "desc" };
  } else {
    // Signed-out or free users see only public deals, capped at 5
    query.where.visibility = "public";
    query.orderBy = { createdAt: "desc" };
    query.take = 5;
  }

  const deals = await prisma.featuredDeal.findMany(query);

  return (
    <>
      <Nav />
      <main className="min-h-dvh bg-background">
        <div className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Featured Deals
        </h1>
        <p className="mt-2 text-muted-foreground">
          Flight deals we've found worth your attention
        </p>

        {deals.length > 0 ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {deals.map((deal) => (
              <DealCard key={deal.id} deal={deal} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-card border border-border bg-card/60 p-8 text-center">
            <p className="text-muted-foreground">No deals available right now.</p>
          </div>
        )}

        {!isSignedIn && (
          <div className="mt-24 rounded-card bg-sky px-8 py-16 text-center shadow-lift">
            <h2 className="font-display text-3xl font-bold md:text-4xl text-primary-foreground">
              Ready to find great deals?
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-primary-foreground">
              Sign up, or try your first month for £3 with code <span className="font-semibold">FIRSTMONTH</span>, to see all our latest deals AND set up your own watches to track flights you actually care about.
            </p>
            <div className="mt-8 flex justify-center">
              <SignUpButton fallbackRedirectUrl="/subscribe" mode="modal">
                <button type="button" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 px-5 py-2.5 text-base bg-coral text-coral-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0">
                  Start watching flights
                </button>
              </SignUpButton>
            </div>
          </div>
        )}
        </div>

        <footer className="border-t border-border py-8 mt-16">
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
    </>
  );
}
