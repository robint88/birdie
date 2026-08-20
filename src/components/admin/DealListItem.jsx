"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatMoney, formatDate } from "@/lib/format";

export default function DealListItem({ deal }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleToggleActive = async () => {
    setLoading(true);
    try {
      await fetch(`/api/deals/${deal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !deal.isActive }),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to permanently delete this deal? This cannot be undone.")) {
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/deals/${deal.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to delete deal");
      }
      router.refresh();
    } catch (err) {
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-card border border-border bg-card/40 p-6 shadow-soft transition-all hover:shadow-lift">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <h3 className="font-semibold text-foreground">
            {deal.departureIata} → {deal.destinationIata}
          </h3>
          <p className="text-sm text-muted-foreground">
            {deal.airline} • {formatDate(new Date(deal.outboundDate))} •{" "}
            {formatMoney(deal.pricePence)}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span
              className={`rounded-full text-xs font-semibold px-2 py-1 ${
                deal.isActive
                  ? "bg-sky/20 text-sky"
                  : "bg-muted/20 text-muted-foreground"
              }`}
            >
              {deal.isActive ? "Active" : "Inactive"}
            </span>
            <span
              className={`rounded-full text-xs font-semibold px-2 py-1 ${
                deal.visibility === "public"
                  ? "bg-land/20 text-land"
                  : "bg-coral/20 text-coral"
              }`}
            >
              {deal.visibility === "public" ? "Public" : "Subscribers Only"}
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-2 items-end">
          <Link
            href={`/admin/deals/${deal.id}/edit`}
            className="rounded bg-sky/20 text-sky px-3 py-1 text-sm font-semibold hover:bg-sky/30"
          >
            Edit
          </Link>
          <button
            onClick={handleToggleActive}
            disabled={loading}
            className="rounded bg-muted/20 text-muted-foreground px-3 py-1 text-sm font-semibold hover:bg-muted/30 disabled:opacity-60"
          >
            {deal.isActive ? "Deactivate" : "Activate"}
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="rounded bg-destructive/20 text-destructive px-3 py-1 text-sm font-semibold hover:bg-destructive/30 disabled:opacity-60"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
