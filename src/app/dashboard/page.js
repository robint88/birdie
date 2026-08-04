import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import Button from "@/components/ui/Button";
import WatchCard from "@/components/WatchCard";
import { PaperPlane } from "@/components/Logo";
import { effectiveStatus } from "@/lib/expiry";

// Signed-in home. Middleware guarantees an authed user reaches this route.
export default async function DashboardPage() {
  const user = await getOrCreateUser();
  const watches = user
    ? await prisma.watch.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      })
    : [];

  // Count only watches actively being checked - expired ones don't count toward
  // "keeping an eye on N". Sort expired watches to the bottom of the grid.
  const activeCount = watches.filter(
    (w) => effectiveStatus(w) === "active"
  ).length;
  const sorted = [...watches].sort(
    (a, b) =>
      (effectiveStatus(a) === "expired" ? 1 : 0) -
      (effectiveStatus(b) === "expired" ? 1 : 0)
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Your watches
          </h1>
          <p className="mt-1 text-muted-foreground">
            {watches.length === 0
              ? "Set a trip and a price, and we'll do the watching."
              : activeCount > 0
                ? `Birdie is keeping an eye on ${activeCount} trip${
                    activeCount === 1 ? "" : "s"
                  }.`
                : "Nothing is being actively watched right now."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button href="/dashboard/billing" variant="ghost" size="md">
            Billing
          </Button>
          <Button href="/dashboard/new" size="lg">
            + New watch
          </Button>
        </div>
      </div>

      {watches.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {sorted.map((watch) => (
            <WatchCard key={watch.id} watch={watch} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 flex flex-col items-center rounded-card border border-dashed border-border bg-card/60 px-6 py-20 text-center">
      <div className="relative mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-sky/20">
        <PaperPlane className="animate-birdie-float h-12 w-12 text-coral" />
      </div>
      <h2 className="font-display text-xl font-semibold text-foreground">
        No trips being watched yet
      </h2>
      <p className="mt-2 max-w-sm text-muted-foreground">
        Where do you want to go? Tell Birdie the where, when and how much, and
        we'll email you when the price is right.
      </p>
      <div className="mt-7">
        <Button href="/dashboard/new" size="lg">
          Watch your first trip
        </Button>
      </div>
    </div>
  );
}
