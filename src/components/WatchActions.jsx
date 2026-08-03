"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";

// Pause / resume / reset / delete controls for a single watch. Talks to the
// /api/watches/:id endpoint and refreshes the server component on success.
// `status` is the effective status (may be "expired" before the DB catches up);
// it defaults to the stored status.
export default function WatchActions({ watch, status = watch.status }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(action) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/watches/${watch.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "That didn't work. Please try again.");
      } else {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm("Delete this watch? Its alert history goes too.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/watches/${watch.id}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Couldn't delete the watch. Please try again.");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Couldn't reach the server.");
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {/* Expired watches can't be checked anymore, so only offer Delete. */}
        {status !== "expired" &&
          (status === "paused" ? (
            <Button size="sm" variant="primary" onClick={() => act("resume")} disabled={busy}>
              Resume watching
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => act("pause")} disabled={busy}>
              Pause
            </Button>
          ))}

        {status === "alerted" && (
          <Button size="sm" variant="success" onClick={() => act("reset")} disabled={busy}>
            Keep watching for cheaper
          </Button>
        )}

        <Button size="sm" variant="danger" onClick={remove} disabled={busy}>
          Delete
        </Button>
      </div>
      {error && (
        <p className="mt-3 text-sm font-medium text-coral-dark">{error}</p>
      )}
    </div>
  );
}
