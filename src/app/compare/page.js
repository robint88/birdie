import Nav from "@/components/Nav";

export const metadata = {
  title: "Birdie vs. Skyscanner vs. Jack's Flight Club - Flight Price Alert Comparison",
  description:
    "How Birdie compares to Skyscanner and Jack's Flight Club. Different tools solve different problems - find out which one matches how you book flights.",
};

export default function ComparePage() {
  return (
    <main className="min-h-dvh bg-background">
      <Nav />
      {/* Header */}
      <div className="border-b border-border">
        <div className="mx-auto max-w-4xl px-6 py-8">
          <h1 className="text-4xl font-bold text-foreground font-fredoka">Birdie vs. Skyscanner vs. Jack's Flight Club</h1>
          <p className="mt-2 text-lg text-muted-foreground">Targeted vs. everywhere · How Birdie compares</p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-16">
        {/* The honest comparison section */}
        <section className="mb-16">
          <h2 className="text-2xl font-bold text-foreground font-fredoka">The honest comparison</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Different tools solve different problems. Skyscanner is a search engine for finding a flight right now. Jack's Flight Club is a curated deals newsletter for people who don't mind travelling wherever's cheap. Birdie is neither, it's a targeted price alert for the specific trip you already have in mind.
          </p>
        </section>

        {/* Comparison Table */}
        <section className="mb-16">
          <div className="rounded-card border border-border bg-card/50 shadow-soft p-6 overflow-x-auto">
            <table className="w-full border-collapse">
            <thead>
              <tr className="border-b-2 border-border">
                <th className="text-left py-5 px-4 font-semibold text-foreground">Feature</th>
                <th className="text-left py-5 px-4 font-semibold text-foreground">Birdie</th>
                <th className="text-left py-5 px-4 font-semibold text-foreground">Skyscanner</th>
                <th className="text-left py-5 px-4 font-semibold text-foreground">Jack's Flight Club</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Set your own route, dates, budget</td>
                <td className="py-5 px-4 text-sky">Yes, that's the whole point</td>
                <td className="py-5 px-4 text-muted-foreground">Route and dates only, no budget field</td>
                <td className="py-5 px-4 text-muted-foreground">No, you get whatever's curated</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Alerts matched to your exact trip</td>
                <td className="py-5 px-4 text-sky">Yes</td>
                <td className="py-5 px-4 text-muted-foreground">Price Alerts on saved routes</td>
                <td className="py-5 px-4 text-muted-foreground">No, broadcast to all members</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">"Anywhere, anytime" deals</td>
                <td className="py-5 px-4 text-muted-foreground">No, only what you asked for</td>
                <td className="py-5 px-4 text-muted-foreground">Optional "Everywhere" search</td>
                <td className="py-5 px-4 text-sky">Yes, that's the format</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Price checks</td>
                <td className="py-5 px-4 text-sky">Multiple times a day</td>
                <td className="py-5 px-4 text-muted-foreground">On search / when saved</td>
                <td className="py-5 px-4 text-muted-foreground">Curated by the team, not automated</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Worldwide routes</td>
                <td className="py-5 px-4 text-sky">Yes, priced in GBP</td>
                <td className="py-5 px-4 text-sky">Yes</td>
                <td className="py-5 px-4 text-muted-foreground">Limited by departure airport coverage</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Direct booking link</td>
                <td className="py-5 px-4 text-sky">Yes, via Kiwi.com, Booking.com, and other trusted platforms</td>
                <td className="py-5 px-4 text-sky">Yes, via partner sites</td>
                <td className="py-5 px-4 text-sky">Yes, via provided links</td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-5 px-4 font-semibold text-foreground">Who runs it</td>
                <td className="py-5 px-4 text-muted-foreground">One person</td>
                <td className="py-5 px-4 text-muted-foreground">Large company</td>
                <td className="py-5 px-4 text-muted-foreground">Team + editorial curation</td>
              </tr>
              <tr>
                <td className="py-5 px-4 font-semibold text-foreground">Cost</td>
                <td className="py-5 px-4 text-sky">£4.99/mo or £50/yr</td>
                <td className="py-5 px-4 text-sky">Free</td>
                <td className="py-5 px-4 text-muted-foreground">Free tier + £48/yr Premium</td>
              </tr>
            </tbody>
          </table>
          </div>
        </section>

        {/* Why this matters */}
        <section className="mb-16 rounded-card border border-border bg-sky/5 p-8">
          <h2 className="text-2xl font-bold text-foreground font-fredoka">Why this matters</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            If you already know where you want to go and roughly when, a deals newsletter is the wrong tool, you'll get emails about flights to places you never asked about, and nothing about the one you actually want. Skyscanner works, but only if you're willing to check back yourself; its alerts are a feature bolted onto a search engine, not the core product.
          </p>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Birdie exists for one job: you tell it a route, a rough window, and the most you'd pay. It checks multiple times a day and only ever emails you when your actual trip hits your actual price. No scrolling past deals to Bangkok when you wanted Tokyo.
          </p>
        </section>

        {/* Fair questions */}
        <section>
          <h2 className="text-2xl font-bold text-foreground font-fredoka">Fair questions</h2>
          <div className="mt-8 space-y-8">
            <div>
              <h3 className="font-semibold text-lg text-foreground">Is Birdie better than Skyscanner?</h3>
              <p className="mt-2 text-muted-foreground">Not better, different. Skyscanner is built for searching now. Birdie is built for waiting quietly until your specific trip becomes affordable, without you having to check.</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg text-foreground">Is Birdie like Jack's Flight Club?</h3>
              <p className="mt-2 text-muted-foreground">No. Jack's Flight Club curates deals to wherever's cheap that week, sent to everyone. Birdie only ever watches the exact route, dates, and price you set, nothing more, nothing broadcast.</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg text-foreground">Does Birdie only work for UK departures?</h3>
              <p className="mt-2 text-muted-foreground">Nope. You can watch flights from anywhere - London, New York, Tokyo... anywhere! Give us your departure city and we'll check it.</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg text-foreground">How often does Birdie check prices?</h3>
              <p className="mt-2 text-muted-foreground">Multiple times a day, every day, for as long as your watch is active.</p>
            </div>
          </div>
        </section>
      </div>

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
    </main>
  );
}
