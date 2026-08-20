export const metadata = {
  title: "Terms of Service - Birdie",
  description: "Birdie Terms of Service",
};

export default function TermsPage() {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-6 py-16 text-foreground">
        <h1 className="text-3xl font-bold font-fredoka">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 4 August 2026</p>

        <div className="mt-8 space-y-8 text-base leading-relaxed">
          <div>
            <p>
              Welcome to Birdie. These terms govern your use of getbirdie.uk (the "Service"),
              operated by Robin Turner ("we", "us", "our"). By creating an account or using
              Birdie, you agree to these terms.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">1. What Birdie Does</h2>
            <p className="mt-3">
              Birdie lets you set a flight route, a target date window, and a maximum price.
              We check flight prices daily using third-party flight data providers and email you
              when a matching fare is found. Birdie is an alerting tool - it does not guarantee
              availability or pricing accuracy at the time you attempt to book, and prices shown
              may have changed or sold out by the time you act on an alert.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">2. Accounts</h2>
            <p className="mt-3">
              You need an account (via Google or email sign-in) to use Birdie. You're responsible
              for keeping your account credentials secure and for all activity under your account.
              You must be at least 18 years old to use Birdie.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">3. Subscriptions and Billing</h2>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li>Birdie is a paid subscription service, billed monthly (£4.99) or annually (£50) via Stripe.</li>
              <li>Subscriptions renew automatically until cancelled.</li>
              <li>You can cancel anytime through your account's billing management page. Cancelling stops future renewals; you keep access until the end of your current paid period. We do not provide refunds for partial billing periods.</li>
              <li>We may change our prices with reasonable notice. Continued use after a price change constitutes acceptance of the new price.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">4. Flight Data and Booking</h2>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li>Flight prices and availability are provided by third-party data sources (including Duffel) and are not guaranteed to be accurate, current, or bookable at the time you view them.</li>
              <li>Birdie may provide links to third-party booking partners (including Kiwi.com) and travel insurance providers (including World Nomads). We are not the seller, travel agent, or insurer for these bookings - you are booking directly with the third party, subject to their own terms.</li>
              <li>We may receive a commission when you book or purchase through these links, at no extra cost to you. This does not influence which flights we show you.</li>
              <li>We are not responsible for the accuracy of third-party listings, the outcome of any booking, or any dispute between you and a third-party provider.</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">5. Acceptable Use</h2>
            <p className="mt-3">You agree not to:</p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Use Birdie for any unlawful purpose</li>
              <li>Attempt to access other users' accounts or data</li>
              <li>Interfere with or disrupt the Service, including attempting to overload our systems</li>
              <li>Scrape, resell, or redistribute data obtained through Birdie without permission</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">6. Availability and Changes</h2>
            <p className="mt-3">
              We aim to keep Birdie running reliably but do not guarantee uninterrupted access.
              We may modify, suspend, or discontinue features at any time. We'll do our best to
              give notice of material changes affecting paid subscribers.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">7. Limitation of Liability</h2>
            <p className="mt-3">Birdie is provided "as is." To the maximum extent permitted by law, we are not liable for:</p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Missed deals, price changes, or unavailability of flights shown in an alert</li>
              <li>Losses arising from your reliance on flight price or availability information</li>
              <li>Any issue arising from a booking made through a third-party link</li>
            </ul>
            <p className="mt-3">
              Our total liability to you for any claim relating to the Service is limited to the
              amount you paid us in the 12 months before the claim arose.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">8. Termination</h2>
            <p className="mt-3">
              You may stop using Birdie and cancel your subscription at any time. We may suspend
              or terminate accounts that violate these terms.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">9. Governing Law</h2>
            <p className="mt-3">These terms are governed by the laws of England and Wales.</p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">10. Contact</h2>
            <p className="mt-3">Questions about these terms: hello@getbirdie.uk</p>
          </div>
        </div>
      </div>

      <footer className="border-t border-border py-8">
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
    </main>
  );
}
