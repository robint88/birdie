import Link from 'next/link';
import Stripe from 'stripe';
import MetaPixelSubscribe from '@/components/MetaPixelSubscribe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// What the customer was actually charged at checkout, after any promo code.
async function getPaidAmount(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId.startsWith('cs_')) return null;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.status !== 'complete' || session.amount_total == null) return null;
    return {
      value: session.amount_total / 100, // GBP minor units -> pounds
      currency: session.currency.toUpperCase(),
    };
  } catch (err) {
    console.error('[subscribe/success] could not read checkout session:', err.message);
    return null;
  }
}

export default async function SuccessPage({ searchParams }) {
  const { session_id } = await searchParams;
  const paid = await getPaidAmount(session_id);
  const eventId = typeof session_id === 'string' && session_id.startsWith('cs_') ? session_id : null;

  return (
    <div className="min-h-dvh bg-background flex flex-col items-center justify-center px-4">
      <MetaPixelSubscribe
        value={paid?.value ?? null}
        currency={paid?.currency ?? null}
        eventId={eventId}
      />
      <div className="text-center max-w-md">
        <div className="text-6xl mb-4">✓</div>
        <h1 className="text-3xl font-bold text-foreground mb-2 font-fredoka">
          Welcome to Birdie
        </h1>
        <p className="text-muted-foreground mb-8">
          Your subscription is active. You can now create unlimited flight watches.
        </p>

        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all px-6 py-3 bg-sky text-sky-foreground shadow hover:shadow-lg hover:-translate-y-1"
        >
          Go to dashboard
        </Link>

        <p className="text-xs text-muted-foreground mt-8">
          You'll receive an email confirmation shortly.
        </p>
      </div>
    </div>
  );
}
