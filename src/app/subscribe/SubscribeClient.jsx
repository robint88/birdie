'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth, SignUpButton } from '@clerk/nextjs';

export default function SubscribeClient({ offerLive }) {
  const { isSignedIn } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const plans = [
    {
      name: 'Monthly',
      price: '£4.99',
      period: 'per month',
      priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_MONTHLY,
      features: [
        'Unlimited flight watches',
        'Daily price checks',
        'Email alerts',
        'Price history charts',
        'Access to exclusive deals',
        'Cancel anytime',
      ],
    },
    {
      name: 'Annual',
      price: '£50',
      period: 'per year',
      period_short: '/year',
      priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ANNUAL,
      features: [
        'Unlimited flight watches',
        'Daily price checks',
        'Email alerts',
        'Price history charts',
        'Access to exclusive deals',
        '2 months free vs monthly',
      ],
      highlighted: true,
    },
  ];

  async function handleCheckout(priceId) {
    // Check if user is signed in first
    if (!isSignedIn) {
      setError('Please sign in to subscribe');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Create checkout session
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create checkout session');
      }

      const { url } = await response.json();

      // Redirect to Stripe Checkout (modern approach)
      window.location.href = url;
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh bg-background">

      {/* Header */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-ink-soft hover:text-ink"
          >
            ← Back to dashboard
          </Link>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-3xl px-6 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight font-fredoka sm:text-5xl">
          Keep Birdie Flying
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Birdie is built and run by one person. A small subscription helps keep it
          going and lets everyone keep watching flights they care about.
        </p>
      </section>

      {/* Plans */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <div className="grid gap-8 md:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-card border p-8 shadow-soft transition-all hover:shadow-lift ${
                plan.highlighted
                  ? 'border-coral/30 bg-coral/5 ring-2 ring-coral/20'
                  : 'border-sky/30 bg-sky/5 ring-2 ring-sky/20'
              }`}
            >

              <h3 className="text-2xl font-bold text-foreground font-fredoka">{plan.name}</h3>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-foreground font-fredoka">
                  {plan.price}
                </span>
                <span className="text-sm text-muted-foreground">
                  {plan.period}
                </span>
              </div>

              {offerLive && !plan.highlighted && (
                <div className="mt-3 inline-flex rounded-full bg-coral/20 px-3 py-1.5 text-xs font-semibold text-coral">
                  £1 for your first month, throughout September - use code SOCIAL1
                </div>
              )}

              {isSignedIn ? (
                <button
                  onClick={() => handleCheckout(plan.priceId)}
                  disabled={loading}
                  className={`mt-6 w-full rounded-xl font-semibold px-5 py-2.5 text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 ${
                    plan.highlighted
                      ? 'bg-coral text-coral-foreground shadow hover:shadow-lift hover:-translate-y-1 active:translate-y-0'
                      : 'bg-sky text-sky-foreground shadow hover:shadow-lift hover:-translate-y-1 active:translate-y-0'
                  } disabled:opacity-60 disabled:cursor-not-allowed`}
                >
                  {loading ? 'Redirecting...' : 'Get started'}
                </button>
              ) : (
                <SignUpButton fallbackRedirectUrl="/subscribe" mode="modal">
                  <button
                    type="button"
                    className={`mt-6 w-full rounded-xl font-semibold px-5 py-2.5 text-sm transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-sky/40 ${
                      plan.highlighted
                        ? 'bg-coral text-coral-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
                        : 'bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0'
                    }`}
                  >
                    Get started
                  </button>
                </SignUpButton>
              )}

              <div className="mt-8 space-y-3 border-t border-border pt-6">
                {plan.features.map((feature) => (
                  <div key={feature} className="flex gap-3">
                    <span className={plan.highlighted ? 'text-coral' : 'text-sky'}>✓</span>
                    <span className="text-foreground">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="mt-8 rounded-card border border-destructive bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>All payments are processed securely by Stripe.</p>
        </div>
      </section>

      <footer className="border-t border-border py-8 mt-16">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Birdie is run by one person. Your subscription helps keep the
            service running and keeps me doing this full-time. Thanks for being here.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Birdie · Flight price alerts · Made for wanderers
          </p>
          <p className="mt-4 flex justify-center gap-6">
            <a
              href="mailto:hello@getbirdie.uk"
              className="text-sm font-medium font-fredoka text-sky underline decoration-sky/30 underline-offset-2 hover:text-sky/80"
            >
              Contact
            </a>
            <a
              href="/terms"
              className="text-sm text-muted-foreground underline decoration-muted-foreground/30 underline-offset-2 hover:text-foreground"
            >
              Terms
            </a>
            <a
              href="/privacy"
              className="text-sm text-muted-foreground underline decoration-muted-foreground/30 underline-offset-2 hover:text-foreground"
            >
              Privacy
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
