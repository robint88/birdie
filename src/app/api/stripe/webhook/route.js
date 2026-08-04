import { prisma } from '@/lib/prisma';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export async function POST(req) {
  try {
    const body = await req.text();
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      return Response.json(
        { error: 'Missing stripe-signature header' },
        { status: 400 }
      );
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error('[webhook] Signature verification failed:', err.message);
      return Response.json({ error: 'Signature verification failed' }, { status: 400 });
    }

    // Handle checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;

      if (session.mode === 'subscription') {
        // Get the customer ID from the session
        const customerId = session.customer;

        // Find user by Stripe customer ID
        const user = await prisma.user.findFirst({
          where: { stripeCustomerId: customerId },
        });

        if (!user) {
          console.warn(`[webhook] User not found for customer ${customerId}`);
          return Response.json({ error: 'User not found' }, { status: 404 });
        }

        // Mark user as subscribed
        await prisma.user.update({
          where: { id: user.id },
          data: { isSubscribed: true },
        });

        console.log(`[webhook] User ${user.id} marked as subscribed`);
      }
    }

    // Handle subscription deleted/cancelled
    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      const customerId = subscription.customer;

      const user = await prisma.user.findFirst({
        where: { stripeCustomerId: customerId },
      });

      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { isSubscribed: false },
        });

        console.log(`[webhook] User ${user.id} subscription cancelled`);
      }
    }

    return Response.json({ received: true });
  } catch (err) {
    console.error('[webhook] Error:', err);
    return Response.json(
      { error: err.message || 'Webhook failed' },
      { status: 500 }
    );
  }
}
