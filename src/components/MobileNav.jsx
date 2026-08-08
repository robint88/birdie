"use client";

import { useState } from "react";
import { SignedIn, SignedOut, SignInButton, SignUpButton } from "@clerk/nextjs";
import Link from "next/link";

export default function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Hamburger button */}
      <button
        onClick={() => setOpen(!open)}
        className="lg:hidden flex flex-col gap-1.5 p-1.5"
        aria-label="Toggle menu"
      >
        <span
          className={`block h-0.5 w-5 bg-foreground transition-all ${
            open ? "rotate-45 translate-y-2" : ""
          }`}
        />
        <span
          className={`block h-0.5 w-5 bg-foreground transition-all ${
            open ? "opacity-0" : ""
          }`}
        />
        <span
          className={`block h-0.5 w-5 bg-foreground transition-all ${
            open ? "-rotate-45 -translate-y-2" : ""
          }`}
        />
      </button>

      {/* Mobile menu */}
      {open && (
        <div className="absolute top-full left-0 right-0 lg:hidden bg-background border-b border-border shadow-lg">
          <div className="flex flex-col gap-0 p-4">
            <Link
              href="/deals"
              className="px-4 py-3 text-sm font-semibold text-foreground hover:bg-card rounded"
              onClick={() => setOpen(false)}
            >
              Deals
            </Link>

            <SignedOut>
              <SignInButton mode="modal">
                <button className="text-left px-4 py-3 text-sm font-semibold text-foreground hover:bg-card rounded">
                  Sign in
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="text-left px-4 py-3 text-sm font-semibold text-coral hover:bg-card rounded">
                  Get started
                </button>
              </SignUpButton>
            </SignedOut>

            <SignedIn>
              <Link
                href="/dashboard"
                className="px-4 py-3 text-sm font-semibold text-foreground hover:bg-card rounded"
                onClick={() => setOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                href="/dashboard/new"
                className="px-4 py-3 text-sm font-semibold text-foreground hover:bg-card rounded"
                onClick={() => setOpen(false)}
              >
                + New watch
              </Link>
              <Link
                href="/dashboard/billing"
                className="px-4 py-3 text-sm font-semibold text-foreground hover:bg-card rounded"
                onClick={() => setOpen(false)}
              >
                Manage subscription
              </Link>
            </SignedIn>
          </div>
        </div>
      )}
    </>
  );
}
