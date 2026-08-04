import Link from "next/link";
import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/auth";
import NewWatchForm from "@/components/NewWatchForm";

export const metadata = {
  title: "New Watch - Birdie",
};

export default async function NewWatchPage() {
  const user = await getOrCreateUser();

  // Gate watch creation: user must be subscribed or grandfathered in.
  // Redirect non-paying new users to subscribe page before showing the form.
  if (!user?.isSubscribed && !user?.isGrandfathered) {
    redirect("/subscribe");
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/dashboard"
        className="text-sm font-semibold text-ink-soft hover:text-ink"
      >
        ← Back to watches
      </Link>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink">
        Watch a new trip
      </h1>
      <p className="mt-1 mb-8 text-ink-soft">
        One card, that's it. Birdie takes it from here.
      </p>
      <NewWatchForm />
    </div>
  );
}
