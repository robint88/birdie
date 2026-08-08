import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import DealForm from "@/components/admin/DealForm";
import DealListItem from "@/components/admin/DealListItem";

const ADMIN_USER_ID = process.env.ADMIN_USER_ID;

export const metadata = {
  title: "Manage Deals - Birdie Admin",
};

export default async function AdminDealsPage() {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;

  if (!adminId || userId !== adminId) {
    notFound();
  }

  const deals = await prisma.featuredDeal.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Featured Deals</h1>
            <p className="mt-1 text-muted-foreground">Manage flight deals</p>
          </div>
          <Link
            href="/admin"
            className="text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Back to admin
          </Link>
        </div>

        {/* Add new deal section */}
        <div className="mt-12 rounded-card border border-border bg-card p-8">
          <h2 className="text-xl font-bold text-foreground">Add New Deal</h2>
          <DealForm />
        </div>

        {/* Deals list */}
        <div className="mt-12">
          <h2 className="text-xl font-bold text-foreground">All Deals ({deals.length})</h2>
          <div className="mt-6 space-y-4">
            {deals.length > 0 ? (
              deals.map((deal) => (
                <DealListItem key={deal.id} deal={deal} />
              ))
            ) : (
              <p className="text-muted-foreground">No deals yet.</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
