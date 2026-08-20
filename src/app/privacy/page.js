export const metadata = {
  title: "Privacy Policy - Birdie",
  description: "Birdie Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh bg-background">
      <div className="mx-auto max-w-2xl px-6 py-16 text-foreground">
        <h1 className="text-3xl font-bold font-fredoka">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 4 August 2026</p>

        <div className="mt-8 space-y-8 text-base leading-relaxed">
          <div>
            <p>
              This policy explains what personal data Birdie (getbirdie.uk) collects, why, and
              how it's handled. Birdie is operated by Robin Turner ("we", "us", "our"). We're
              based in the UK and comply with UK GDPR.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">1. What We Collect</h2>
            <div className="mt-3 space-y-3">
              <div>
                <p className="font-semibold text-foreground">Account information:</p>
                <p>
                  your name and email address, collected when you sign up (via Google or email,
                  through our authentication provider, Clerk).
                </p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Watch data:</p>
                <p>
                  the routes, dates, and price targets you set, plus the flight results and price
                  history we find for you.
                </p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Payment information:</p>
                <p>
                  if you subscribe, payment is processed by Stripe. We do not store your full card
                  details ourselves - Stripe handles this directly and securely.
                </p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Usage data:</p>
                <p>
                  we use Vercel Analytics and Microsoft Clarity to understand how visitors use the
                  site (pages viewed, general navigation patterns, and session behaviour such as
                  clicks and scrolling). This helps us fix problems and improve the product. These
                  tools may use cookies or similar technologies.
                </p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Email activity:</p>
                <p>
                  we use Resend to send account, alert, and digest emails. Basic delivery data
                  (e.g. whether an email was delivered) may be logged by this provider.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">2. Why We Collect It</h2>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li>To provide the core Service (checking flights and sending you alerts)</li>
              <li>To process your subscription payment</li>
              <li>To communicate with you about your account, alerts, or support requests</li>
              <li>To understand and improve how Birdie works</li>
              <li>To meet legal and accounting obligations</li>
            </ul>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">3. Who We Share Data With</h2>
            <p className="mt-3">
              We don't sell your personal data. We share limited data with the following service
              providers, each acting under their own privacy terms, solely to help us run Birdie:
            </p>
            <ul className="mt-3 space-y-2 list-disc list-inside">
              <li><span className="font-semibold">Clerk</span> - authentication</li>
              <li><span className="font-semibold">Stripe</span> - payment processing</li>
              <li><span className="font-semibold">Resend</span> - email delivery</li>
              <li><span className="font-semibold">Neon</span> - database hosting</li>
              <li><span className="font-semibold">Vercel</span> - application hosting and analytics</li>
              <li><span className="font-semibold">Duffel</span> - flight search (we send route/date/price parameters to retrieve flight data; we do not send your personal details to Duffel unless you use a live booking feature that requires it)</li>
              <li><span className="font-semibold">Microsoft Clarity</span> - site behaviour analytics</li>
            </ul>
            <p className="mt-3">
              If you click a link to a third-party booking or insurance partner (such as Kiwi.com
              or World Nomads), any information you provide from that point on is governed by
              their privacy policy, not ours.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">4. How Long We Keep Data</h2>
            <p className="mt-3">
              We keep your account and watch data for as long as your account is active. If you
              delete your account, we'll remove your personal data within a reasonable period,
              except where we're required to retain records (e.g. for tax purposes relating to
              payments).
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">5. Your Rights</h2>
            <p className="mt-3">Under UK GDPR, you have the right to:</p>
            <ul className="mt-2 space-y-2 list-disc list-inside">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Object to or restrict certain processing</li>
              <li>Request a copy of your data in a portable format</li>
            </ul>
            <p className="mt-3">To exercise any of these rights, email hello@getbirdie.uk.</p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">6. Cookies</h2>
            <p className="mt-3">
              We use essential cookies to keep you signed in, and analytics cookies (via Vercel
              Analytics and Microsoft Clarity) to understand site usage. You can control cookies
              through your browser settings.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">7. Children</h2>
            <p className="mt-3">
              Birdie is not intended for anyone under 18. We don't knowingly collect data from
              children.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">8. Changes to This Policy</h2>
            <p className="mt-3">
              We may update this policy from time to time. Material changes will be reflected with
              an updated "last updated" date.
            </p>
          </div>

          <div>
            <h2 className="text-xl font-bold font-fredoka">9. Contact</h2>
            <p className="mt-3">Questions about this policy or your data: hello@getbirdie.uk</p>
            <p className="mt-2 text-sm">
              You also have the right to lodge a complaint with the UK's Information Commissioner's
              Office (ICO) at ico.org.uk if you believe your data has been mishandled.
            </p>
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
