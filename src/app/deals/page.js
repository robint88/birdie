import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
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
          <div className="mt-16 rounded-card border border-sky bg-sky/5 px-8 py-6 text-center">
            <p className="text-foreground">
              Sign up, or try your first month for £3 with code{" "}
              <span className="font-semibold">FIRSTMONTH</span>, to see all our latest deals AND set up your own watches to track flights you actually care about.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link href="/subscribe" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all px-5 py-2.5 text-sm bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0">
                See all deals
              </Link>
              <Link href="/" className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all px-5 py-2.5 text-sm bg-coral text-coral-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0">
                Learn more
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
