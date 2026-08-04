'use client';

import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import Link from 'next/link';
import Button from '@/components/ui/Button';

export default function SubscribePage() {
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
        '2 months free vs monthly',
      ],
      highlighted: true,
    },
  ];

  async function handleCheckout(priceId) {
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

      const { sessionId } = await response.json();

      // Redirect to Stripe Checkout
      const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
      await stripe.redirectToCheckout({ sessionId });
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
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Keep Birdie running
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Birdie is built and run by one person. A small subscription helps keep it
          going and lets everyone keep watching flights they care about.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Free forever for existing users.
        </p>
      </section>

      {/* Plans */}
      <section className="mx-auto max-w-5xl px-6 pb-24">
        <div className="grid gap-8 md:grid-cols-2">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-card border p-8 ${
                plan.highlighted
                  ? 'border-sky bg-sky/5 ring-2 ring-sky/20'
                  : 'border-border'
              }`}
            >
              {plan.highlighted && (
                <div className="mb-4 inline-flex rounded-full bg-sky/20 px-3 py-1 text-xs font-semibold text-sky">
                  Most popular
                </div>
              )}

              <h3 className="text-2xl font-bold text-foreground">{plan.name}</h3>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-foreground">
                  {plan.price}
                </span>
                <span className="text-sm text-muted-foreground">
                  {plan.period}
                </span>
              </div>

              <button
                onClick={() => handleCheckout(plan.priceId)}
                disabled={loading}
                className={`mt-6 w-full rounded-xl font-semibold px-6 py-3 transition-all ${
                  plan.highlighted
                    ? 'bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-1'
                    : 'bg-sky/10 text-sky hover:bg-sky/20'
                } disabled:opacity-60 disabled:cursor-not-allowed`}
              >
                {loading ? 'Redirecting...' : 'Get started'}
              </button>

              <div className="mt-8 space-y-3 border-t border-border pt-6">
                {plan.features.map((feature) => (
                  <div key={feature} className="flex gap-3">
                    <span className="text-sky">✓</span>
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
          <p className="mt-2">
            Test card: 4242 4242 4242 4242 (any expiry, any CVC)
          </p>
        </div>
      </section>
    </div>
  );
}
