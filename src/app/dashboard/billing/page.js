import Link from 'next/link';
import { getOrCreateUser } from '@/lib/auth';
import Button from '@/components/ui/Button';
import BillingPortalButton from '@/components/BillingPortalButton';

export const metadata = {
  title: 'Billing - Birdie',
};

export default async function BillingPage() {
  const user = await getOrCreateUser();

  if (!user) {
    return null;
  }

  const isSubscribed = user.isSubscribed || user.isGrandfathered;
  const isPaidSubscriber = user.isSubscribed && !user.isGrandfathered;

  return (
    <div className="max-w-2xl">
      <Link
        href="/dashboard"
        className="text-sm font-semibold text-ink-soft hover:text-ink"
      >
        ← Back to watches
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground">
        Billing & subscription
      </h1>

      <div className="mt-8 rounded-card border border-border p-6">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-foreground">
            Subscription status
          </h2>
          <p className="mt-2 text-muted-foreground">
            {user.isGrandfathered && !user.isSubscribed && (
              <>
                <span className="inline-block rounded-full bg-land/20 px-3 py-1 text-sm font-semibold text-land">
                  Grandfathered (free forever)
                </span>
                <span className="mt-3 block text-sm">
                  You signed up before we launched pricing, so you have permanent free access to Birdie. Thanks for being here from the start.
                </span>
                <span className="mt-3 block text-sm">
                  If you'd ever like to support Birdie anyway, a{' '}
                  <Link href="https://buymeacoffee.com/getbirdie" className="font-semibold text-land hover:text-land/80 underline">
                    coffee
                  </Link>
                  {' '}always helps keep things running. Totally optional, just appreciated.
                </span>
              </>
            )}
            {user.isSubscribed && (
              <>
                <span className="inline-block rounded-full bg-sky/20 px-3 py-1 text-sm font-semibold text-sky">
                  Active subscriber
                </span>
                <span className="mt-3 block text-sm">
                  Your subscription is active. You can manage your billing, change your plan, or cancel anytime.
                </span>
              </>
            )}
            {!isSubscribed && (
              <>
                <span className="inline-block rounded-full bg-muted/40 px-3 py-1 text-sm font-semibold text-muted-foreground">
                  Not subscribed
                </span>
              </>
            )}
          </p>
        </div>

        {isPaidSubscriber && (
          <>
            <div className="border-t border-border pt-6">
              <h3 className="font-semibold text-foreground">Manage subscription</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                View your billing history, change your plan, update your payment method, or cancel your subscription.
              </p>
              <div className="mt-4">
                <BillingPortalButton />
              </div>
            </div>
          </>
        )}
      </div>

      {!isSubscribed && (
        <div className="mt-8 rounded-card border border-border bg-sky/5 p-6">
          <h2 className="font-semibold text-foreground">Ready to subscribe?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            £4.99/month or £50/year. Start watching flights with unlimited alerts.
          </p>
          <div className="mt-4">
            <Button href="/subscribe" size="md">
              View pricing
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
