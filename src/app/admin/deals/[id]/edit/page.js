import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import DealForm from "@/components/admin/DealForm";

export const metadata = {
  title: "Edit Deal - Birdie Admin",
};

export default async function EditDealPage({ params }) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;

  if (!adminId || userId !== adminId) {
    notFound();
  }

  const { id } = await params;
  const deal = await prisma.featuredDeal.findUnique({
    where: { id },
  });

  if (!deal) {
    notFound();
  }

  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Edit Deal</h1>
            <p className="mt-1 text-muted-foreground">
              {deal.departureIata} → {deal.destinationIata}
            </p>
          </div>
          <Link
            href="/admin/deals"
            className="text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            ← Back to deals
          </Link>
        </div>

        <div className="mt-8 rounded-card border border-border bg-card p-8">
          <DealForm deal={deal} />
        </div>
      </div>
    </main>
  );
}
