import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import Button from "@/components/ui/Button";
import WatchCard from "@/components/WatchCard";
import { PaperPlane } from "@/components/Logo";

// Signed-in home. Middleware guarantees an authed user reaches this route.
export default async function DashboardPage() {
  const user = await getOrCreateUser();
  const watches = user
    ? await prisma.watch.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      })
    : [];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            Your watches
          </h1>
          <p className="mt-1 text-ink-soft">
            {watches.length > 0
              ? `Birdie is keeping an eye on ${watches.length} trip${
                  watches.length === 1 ? "" : "s"
                }.`
              : "Set a trip and a price, and we'll do the watching."}
          </p>
        </div>
        <Button href="/dashboard/new" size="lg">
          + New watch
        </Button>
      </div>

      {watches.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {watches.map((watch) => (
            <WatchCard key={watch.id} watch={watch} />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 flex flex-col items-center rounded-card border border-dashed border-sky-200 bg-white/60 px-6 py-20 text-center">
      <div className="relative mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-sky-100">
        <PaperPlane className="animate-float h-12 w-12" />
      </div>
      <h2 className="text-xl font-semibold text-ink">
        No trips being watched yet
      </h2>
      <p className="mt-2 max-w-sm text-ink-soft">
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
