"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
} from "@clerk/nextjs";
import Logo from "@/components/Logo";
import Button from "@/components/ui/Button";
import MobileNav from "@/components/MobileNav";

// Top nav used on the landing page and dashboard. Shows auth-aware actions:
// sign in / get started when logged out; dashboard + new-watch links + avatar
// when logged in.
export default function Nav() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchUnreadCount() {
      try {
        const res = await fetch("/api/alerts/unread-count", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setUnreadCount(data.count);
        }
      } catch (error) {
        console.error("Failed to fetch unread alert count:", error);
      } finally {
        setIsLoading(false);
      }
    }

    // Fetch immediately on mount
    fetchUnreadCount();

    // Poll every 15 seconds to catch new alerts
    const interval = setInterval(fetchUnreadCount, 15000);

    // Also refetch when window regains focus (user switches tabs)
    const handleFocus = () => fetchUnreadCount();
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const displayCount = unreadCount > 9 ? "9+" : unreadCount;

  return (
    <header className="w-full">
      <nav className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <MobileNav unreadCount={unreadCount} displayCount={displayCount} />
        <div className="hidden lg:flex items-center gap-2 sm:gap-3">
          <SignedOut>
            <Button href="/deals" variant="ghost" size="md">
              Deals
            </Button>
            <Button href="/compare" variant="ghost" size="md">
              Compare
            </Button>
            <SignInButton mode="modal">
              <button className="text-sm font-semibold text-muted-foreground hover:text-foreground">
                Sign in
              </button>
            </SignInButton>
            {/* Signed-out CTAs go to /subscribe first; the account is created there,
                as part of picking a plan, rather than before the visitor has seen one. */}
            <Link
              href="/subscribe"
              className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 px-5 py-2.5 text-sm bg-coral text-coral-foreground shadow-soft hover:shadow-lift hover:-translate-y-0.5 active:translate-y-0"
            >
              Get started
            </Link>
          </SignedOut>
          <SignedIn>
            <Button href="/deals" variant="ghost" size="md">
              Deals
            </Button>
            <Button href="/compare" variant="ghost" size="md">
              Compare
            </Button>
            <div className="relative">
              <Button href="/dashboard" variant="ghost" size="md">
                Dashboard
              </Button>
              {unreadCount > 0 && (
                <div className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-coral text-xs font-bold text-white shadow-md">
                  {displayCount}
                </div>
              )}
            </div>
            {/* New watch: full label on wider screens, compact "+" on mobile so
                the nav doesn't overflow. */}
            <Button href="/dashboard/new" size="md" aria-label="New watch">
              <span className="hidden sm:inline">+ New watch</span>
              <span className="sm:hidden">+</span>
            </Button>
            <UserButton appearance={{ elements: { avatarBox: "h-9 w-9" } }}>
              <UserButton.MenuItems>
                <UserButton.Link label="Manage subscription" href="/dashboard/billing" />
              </UserButton.MenuItems>
            </UserButton>
          </SignedIn>
        </div>
      </nav>
    </header>
  );
}
