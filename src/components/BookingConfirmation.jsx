"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";

// Prompt asking if the user booked this flight. Only shows if the alert
// hasn't been answered yet (bookingConfirmed is null).
export default function BookingConfirmation({ alert, onConfirmation }) {
  const [isOpen, setIsOpen] = useState(true);
  const [showRefInput, setShowRefInput] = useState(false);
  const [reference, setReference] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || alert.bookingConfirmed !== null) {
    return null;
  }

  const handleYes = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/alerts/${alert.id}/booking`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingConfirmed: true,
          bookingReference: reference || null,
        }),
      });

      if (res.ok) {
        setIsOpen(false);
        onConfirmation?.();
      }
    } catch (err) {
      console.error("Failed to submit booking confirmation:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNo = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/alerts/${alert.id}/booking`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingConfirmed: false,
          bookingReference: null,
        }),
      });

      if (res.ok) {
        setIsOpen(false);
        onConfirmation?.();
      }
    } catch (err) {
      console.error("Failed to submit booking confirmation:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-card border border-sky-100 bg-sky-50/50 p-5">
      <p className="text-sm font-medium text-ink mb-4">
        Did you end up booking this flight?
      </p>

      {showRefInput && (
        <div className="mb-4">
          <label
            htmlFor="booking-ref"
            className="block text-xs uppercase tracking-wide text-ink-soft mb-2"
          >
            Booking reference (optional)
          </label>
          <input
            id="booking-ref"
            type="text"
            placeholder="e.g., AB12CD"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-sky-200 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-400"
            disabled={isSubmitting}
          />
          <p className="text-xs text-ink-soft mt-1">
            Your confirmation number (not required)
          </p>
        </div>
      )}

      <div className="flex gap-2">
        {showRefInput ? (
          <>
            <Button
              onClick={handleYes}
              disabled={isSubmitting}
              size="sm"
              className="bg-sky-600 text-white hover:bg-sky-700"
            >
              {isSubmitting ? "Saving..." : "Confirm"}
            </Button>
            <Button
              onClick={() => setShowRefInput(false)}
              disabled={isSubmitting}
              size="sm"
              variant="secondary"
            >
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button
              onClick={() => setShowRefInput(true)}
              disabled={isSubmitting}
              size="sm"
              className="bg-coral text-white hover:bg-coral-dark"
            >
              Yes
            </Button>
            <Button
              onClick={handleNo}
              disabled={isSubmitting}
              size="sm"
              variant="secondary"
            >
              No
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
