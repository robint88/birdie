# 🐦 Birdie

Flight price alerts, minus the faff. Pick a departure city, a destination, a
travel window (with flexible days either side) and a max price — Birdie checks
fares daily and emails you the moment they drop below your target.

This is **v1**: search + alerting + auth. No payments, no in-app booking (both v2).

## Stack

| Concern     | Tool                                    |
| ----------- | --------------------------------------- |
| Framework   | Next.js (App Router), **plain JS**      |
| Database    | Postgres (Neon)                         |
| ORM         | Prisma                                  |
| Auth        | Clerk                                   |
| Flight data | **Duffel** Offer Requests (looped/date) |
| Email       | Resend                                  |
| Scheduling  | Vercel Cron → `/api/cron/check-watches` |
| Hosting     | Vercel                                  |

> This project is intentionally **JavaScript only** — please don't add
> `.ts`/`.tsx` files or JSDoc type annotations.

## Getting started

1. **Install**

   ```bash
   npm install
   ```

2. **Configure env** — copy `.env.example` to `.env` and fill in the values
   (Neon, Clerk, Duffel, Resend, a random `CRON_SECRET`).

   ```bash
   cp .env.example .env
   ```

3. **Create the database schema** (against your Neon DB):

   ```bash
   npm run db:push        # or: npx prisma migrate dev --name init
   ```

4. **Run**

   ```bash
   npm run dev            # http://localhost:3000
   ```

## Project layout

```
src/
  app/
    page.js                          Landing page
    dashboard/                       Signed-in area (list / new / detail)
    api/watches/                     CRUD for watches (Clerk-gated)
    api/cron/check-watches/          Daily sweep of real user watches (secret-gated)
    api/cron/check-house-routes/     Separate daily sweep of seeded house routes
  components/                        UI + shared components
  lib/
    prisma.js                        Prisma client singleton
    auth.js                          Clerk user -> DB user
    duffel.js                        Duffel flight client (standalone)
    checkWatches.js                  The daily job logic
    email.js                         Resend alert email
    format.js  validation.js  airports.js
prisma/schema.prisma
scripts/test-duffel.js               Manchester -> Tokyo smoke test
vercel.json                          Cron schedule
```

## Flight search: the date model & why Duffel

A watch has a **single target departure date** (`departureDate`) with a
flexibility of ±`flexDays`. For return trips it also has a **trip length** —
`tripDurationDays` (nights away) with ±`durationFlexDays` — rather than an
independent return date. This matters: the return is always calculated
_relative to whichever outbound date is being tried_, so the trip length stays
close to what the user asked for, instead of pairing a cheap outbound with a
cheap-but-unrelated return spanning some random number of weeks.

Kiwi.com Tequila is invitation-only for new developers, so Birdie uses
**Duffel** instead. Duffel's Offer Requests API takes **one fixed departure
date per call** (and one fixed return date for round trips) — it has no
single-call date-range search. So [`src/lib/duffel.js`](src/lib/duffel.js)
**loops**: it enumerates candidate outbound dates across
`departureDate ± flexDays`, and for round trips pairs each one with its own
return window `(outbound + tripDurationDays ± durationFlexDays)`, fires one
Offer Request per date (pair), concurrency-limited, and keeps the cheapest.
Wide windows are evenly stride-sampled under a call budget (the `MAX_*`
constants) so the number of API calls stays bounded.

`duffel.js`'s public interface is `searchCheapestFlight`, `searchWindow`,
`suggestPlaces`, and `isMockEnabled`.

### Place autocomplete (city vs airport)

The "flying from / to" fields are a live autocomplete backed by Duffel's Place
Suggestions API (`GET /places/suggestions`), proxied through
[`/api/places`](src/app/api/places/route.js) so the Duffel token stays
server-side (auth-gated via middleware). Suggestions include both **airports**
(e.g. Heathrow / LHR) and **cities / metro areas** (e.g. London / LON — "all
airports"); the user can pick either, and we store its IATA code exactly as
today (so this changed only the form, not stored data).

**How a city code behaves in search (settled — don't re-investigate):** Duffel's
Offer Request accepts either an airport IATA code **or a city / metro code**
(LON, NYC, TYO…) as origin/destination, and for a city code it **automatically
searches across every airport in that metro area**. So we pass the chosen code
straight through — **no per-airport looping on our side**. See the comment on
`requestCheapestOffer` in [duffel.js](src/lib/duffel.js) and Duffel's
[offer-request docs](https://duffel.com/docs/api/offer-requests/create-offer-request).

In mock mode, `/api/places` (and the browser, via `NEXT_PUBLIC_MOCK_FLIGHTS`)
serve a small illustrative list from [airports.js](src/lib/airports.js) instead
of calling Duffel — it's no longer a full dataset.

## Testing the pieces

**Flight search (before wiring anything else):**

```bash
node --env-file=.env scripts/test-duffel.js
```

Runs the brief's canonical Manchester → Tokyo, ±3 days example and prints the
cheapest fare.

**No Duffel access yet? Use mock mode.** Set `MOCK_FLIGHTS=1` in `.env` and the
flight client returns deterministic fake fares instead of calling Duffel — so
you can exercise the full create → cron → alert → email loop today. The smoke
test above works in mock mode too.

**The cron sweep, manually:**

```bash
curl -X POST http://localhost:3000/api/cron/check-watches \
  -H "x-cron-secret: $CRON_SECRET"
```

Returns a JSON summary of what was checked/alerted. Run this against a DB that
has at least one active watch.

## How the daily job works

A watch's `status` is one of `active | paused | alerted | expired`.

At the start of the sweep, any **active** watch whose search window has already
passed is flipped to **`expired`** and skipped — no Duffel call is wasted on a
flight that can no longer exist. The cut-off (`lastSearchDate`, in
[src/lib/expiry.js](src/lib/expiry.js)) is `departureDate + flexDays` for one-way
watches, or `departureDate + flexDays + tripDurationDays + durationFlexDays`
(the latest possible return) for return watches. The UI also treats an
active-but-passed watch as expired immediately, before the next cron run.

For each remaining **active** watch: search Duffel across
`departureDate ± flexDays` (looping per date, see above), record
`lastCheckedAt` + `lastResult` regardless of outcome, and when
the cheapest fare ≤ `maxPrice`: create an `Alert`, email the user via Resend,
and flip the watch to `alerted` so it won't email again tomorrow. The user can
hit **"Keep watching for cheaper"** to reset it to `active`.

Expiry sends **no** email — a watch just quietly stops being checked.

Prices are stored in **pence** everywhere (`maxPrice`, `Alert.price`,
`lastResult.price`) to avoid float rounding.

### Flight details vs. the email (deliberate)

Every check captures the **full** offer from Duffel — airline(s), flight
number(s), departure/arrival times and airports (both legs for returns), cabin
class, and Duffel's offer id/expiry — via `buildFlightDetails` in
[duffel.js](src/lib/duffel.js). This structured object is stored on the watch's
`lastResult.details` and on each `Alert.rawResult` (the shape a future booking
flow needs, so we don't throw data away). The dashboard card shows a summary
(airline + times) and the detail page shows everything, including per-alert
history.

The **alert email is deliberately minimal** — destination + price + a prompt to
log in, and nothing else (no airline, flight number, times or dates). This
drives the click-through back to Birdie, which matters commercially for booking
later. See the note in [email.js](src/lib/email.js) — keep it that way.

Run the end-to-end mock check (no DB needed) with:

```bash
MOCK_FLIGHTS=1 node --import ./scripts/alias.register.mjs scripts/test-details.js
```

## Deploying to Vercel

1. Push to a Git repo and import into Vercel.
2. Add every var from `.env.example` in **Project → Settings → Environment
   Variables** (including `CRON_SECRET`).
3. `vercel.json` registers two daily crons, deliberately at different times so
   they run as separate invocations: **user watches at 06:00 UTC**
   (`/api/cron/check-watches`) and **house routes at 07:00 UTC**
   (`/api/cron/check-house-routes`). This isolation means a house-route
   slowdown can never eat into the user-alert run's ~270s budget. Vercel
   automatically attaches `Authorization: Bearer $CRON_SECRET` to both.
   (Note: with Fluid Compute enabled, Vercel's Hobby plan caps function duration
   at 300s — long enough for a run to span several of Duffel's 60s rate-limit
   windows; it still limits cron frequency/count, but two daily crons is fine.)
4. `npm run build` runs `prisma generate` first, so the client is always fresh.

### House routes (seeded internal tracking)

`isHouseRoute` watches are seeded internal routes (owned by a synthetic system
user) for building price history / content — not real user searches. They're
**log-only** (never alert/email), search a **rolling 90-day window** sampled to
`HOUSE_SAMPLE_DATES` dates, **never expire**, and are **excluded from all
user-facing/admin "real demand" metrics**. Seed/refresh them with:

```bash
node --env-file=.env scripts/seed-house-routes.mjs
```

**Rate limiting & batch rotation.** Duffel rate-limits Offer Requests, so
[duffel.js](src/lib/duffel.js) throttles dispatch to `DUFFEL_MAX_RPS` req/s
(default 5, read live) and backs off on 429/`RateLimit-*` headers. Even
throttled, Duffel's ~10-per-60s Offer Requests limit means all house routes still
won't fit one run, so the house cron processes a **rotating slice**
(`HOUSE_BATCH_SIZE`, 12 routes — sized so its calls fit the ~4-5 rate-limit
windows a ~270s Fluid Compute run spans) each run. The slice rotates **by date**
(`floor(daysSinceEpoch) mod batchCount`) — no stored cursor, no extra cron jobs —
so a single daily cron covers every route over a
`ceil(total / HOUSE_BATCH_SIZE)`-day cycle (currently 4 days). Pass `?batch=N` to
run a specific slice (e.g. if you later add staggered cron times on Pro for
same-day full coverage).

## v2 (not built here)

Stripe one-off payment + free-tier limits, Duffel in-app booking, booking
commission.
