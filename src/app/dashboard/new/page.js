import Link from "next/link";
import NewWatchForm from "@/components/NewWatchForm";

export const metadata = {
  title: "New watch — Birdie",
};

export default function NewWatchPage() {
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
