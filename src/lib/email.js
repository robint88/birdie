import { Resend } from "resend";
import { formatMoney } from "@/lib/format";

// Lazily construct the Resend client so importing this module never throws when
// the key is absent (e.g. during build). Callers get a clear error at send time.
function client() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  return new Resend(key);
}

// Base URL for links in emails. Comes from NEXT_PUBLIC_APP_URL.
//
// ⚠️ NEXT_PUBLIC_* vars are inlined at BUILD time, so this value is baked in when
// the app is built - if you change it in Vercel you must REDEPLOY for emails to
// pick it up. Locally, .env should set it to http://localhost:3000.
function appUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL;
  if (raw && raw.trim()) {
    return raw.trim().replace(/\/+$/, ""); // drop any trailing slash
  }

  // Missing/empty - fall back LOUDLY rather than silently shipping a bad link.
  // localhost is fine for local dev; in production use an obviously-broken host
  // so a misconfigured link is impossible to miss in testing.
  if (process.env.NODE_ENV === "production") {
    console.error(
      "NEXT_PUBLIC_APP_URL is not set at build time - email links will be broken. " +
        "Set it in Vercel and redeploy."
    );
    return "https://app-url-not-configured.invalid";
  }
  return "http://localhost:3000";
}

// Shared email header with Birdie logo. Used by all email types.
// Note: Gmail and other email clients don't support @font-face, so the Fredoka
// font-family declaration is included as a best-effort; clients will fall back
// to the system fonts listed. The coral color will render consistently.
function emailHeader() {
  return `<tr><td style="background:#ffffff;padding:28px 32px;text-align:center;border-bottom:1px solid #f0f0f0;">
    <a href="https://getbirdie.uk" style="text-decoration:none;display:inline-block;">
      <span style="color:#f4623f;font-size:24px;font-weight:600;font-family:Fredoka,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;letter-spacing:-0.5px;">🐦 Birdie</span>
    </a>
  </td></tr>`;
}

/**
 * Build the price-drop alert email. Deliberately MINIMAL: destination + price +
 * a prompt to log in. It intentionally omits airline, flight numbers, times,
 * dates and every other flight specific - those live only on the platform, to
 * drive the click-through back to Birdie (and set up booking later). Keep it
 * that way: do not add flight details here.
 *
 * @param {object} args
 * @param {object} args.watch       the Watch row (destination, currency, id)
 * @param {number} args.pricePence  fare found, in pence
 * @returns {{ subject: string, html: string, text: string }}
 */
export function buildAlertEmail({ watch, pricePence }) {
  const price = formatMoney(pricePence, watch.currency);
  const dest = watch.destinationCity;
  const link = `${appUrl()}/dashboard/watch/${watch.id}`;
  const subject = `🐦 We found ${dest} for ${price}`;

  const text = [
    `Good news - we found a flight to ${dest} for ${price}, below your target.`,
    ``,
    `Log in to Birdie to see the full flight details - airline, times and dates:`,
    link,
    ``,
    `- Birdie`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;color:#566579;font-size:14px;">The price is right</p>
            <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;">
              ${dest} for <span style="color:#f4623f;">${price}</span>
            </h1>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              We found a flight to <strong>${dest}</strong> below your target
              price. Log in to Birdie to see the full details - airline, times
              and dates - and to keep watching for something even cheaper.
            </p>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              See the flight on Birdie
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              Prices move fast - log in to see the specifics while they last.
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/**
 * Build the one-time welcome email sent when a user first signs up. Warm and
 * short: what Birdie does + a button to create their first watch.
 *
 * @param {object} [args]
 * @param {string|null} [args.name]  the user's first name, if known
 * @returns {{ subject: string, html: string, text: string }}
 */
export function buildWelcomeEmail({ name } = {}) {
  const greeting = name ? `Hi ${name},` : "Hi there,";
  const link = `${appUrl()}/dashboard/new`;
  const subject = "Welcome to Birdie 🐦";

  const text = [
    greeting,
    ``,
    `Welcome to Birdie - flight price alerts without the faff.`,
    ``,
    `Here's the idea: pick a destination, a rough travel date and the most you'd`,
    `happily pay. Birdie checks fares every day and emails you the moment they`,
    `drop below your target - so you can stop refreshing tabs.`,
    ``,
    `Set up your first watch here:`,
    link,
    ``,
    `Happy travels,`,
    `- Birdie`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;">Welcome aboard!</h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              ${greeting} thanks for joining Birdie - flight price alerts without
              the faff.
            </p>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              Pick a destination, a rough travel date and the most you'd happily
              pay. We'll check fares every day and email you the moment they drop
              below your target - no more refreshing tabs.
            </p>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              Create your first watch
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              Where do you want to go?
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/**
 * Send the welcome email via Resend.
 *
 * @param {object} args
 * @param {string} args.to           recipient email
 * @param {string|null} [args.name]  the user's first name, if known
 */
export async function sendWelcomeEmail({ to, name = null }) {
  const { subject, html, text } = buildWelcomeEmail({ name });

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

/**
 * Send the price-drop alert email via Resend.
 *
 * @param {object} args
 * @param {string} args.to          recipient email
 * @param {object} args.watch       the Watch row
 * @param {number} args.pricePence  fare found, in pence
 */
export async function sendAlertEmail({ to, watch, pricePence }) {
  const { subject, html, text } = buildAlertEmail({ watch, pricePence });

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

/**
 * Build the no-flights notification email. Sent once after 5 consecutive
 * checks with no results, to explain the pause and suggest next steps.
 *
 * @param {object} args
 * @param {object} args.watch  the Watch row (departure/destination cities)
 * @returns {{ subject: string, html: string, text: string }}
 */
export function buildNoFlightsEmail({ watch }) {
  const route = `${watch.departureCity} → ${watch.destinationCity}`;
  const link = `${appUrl()}/dashboard/watch/${watch.id}`;
  const subject = `${watch.departureCity} → ${watch.destinationCity}: no flights found`;

  const text = [
    `Hey,`,
    ``,
    `We've checked ${route} a few times now and haven't found any flights showing`,
    `up. That can happen with certain routes or date combinations.`,
    ``,
    `Rather than keep checking with no results to show you, we've paused this`,
    `watch for now. Worth double-checking the airports you picked, since sometimes`,
    `connecting flights use different airports than expected, which we can't always`,
    `cover. Or try a wider date range, then just reactivate the watch whenever`,
    `you're ready.`,
    ``,
    `When you're ready, log in to reactivate:`,
    link,
    ``,
    `Robin`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;color:#566579;font-size:14px;">Watch paused</p>
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;">
              No flights found on ${route}
            </h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              We've checked ${route} a few times now and haven't found any flights
              showing up. That can happen with certain routes or date combinations.
            </p>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              Rather than keep checking with no results to show you, we've paused
              this watch for now. Worth double-checking the airports you picked,
              since sometimes connecting flights use different airports than expected,
              which we can't always cover. Or try a wider date range, then just
              reactivate the watch whenever you're ready.
            </p>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              Reactivate your watch
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              You can make changes and reactivate whenever you're ready.
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/**
 * Send the no-flights pause notification via Resend.
 *
 * @param {object} args
 * @param {string} args.to     recipient email
 * @param {object} args.watch  the Watch row
 */
export async function sendNoFlightsEmail({ to, watch }) {
  const { subject, html, text } = buildNoFlightsEmail({ watch });

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

/**
 * Build the fortnightly digest email. Lists all active watches with price
 * history in the last 14 days, using varied phrasing for each.
 *
 * @param {object} args
 * @param {string|null} args.name  user's first name, if known
 * @param {Array<object>} args.watches  array of {watch, cheapestPence, currency}
 * @returns {{ subject: string, html: string, text: string }}
 */
export function buildDigestEmail({ name, watches }) {
  const greeting = name ? `Hey ${name},` : "Hey,";

  const variants = [
    (dep, dest, price, target) =>
      `${dep} → ${dest} - cheapest we've seen this fortnight was ${price}. Still a bit above your ${target} target, but we're on it.`,
    (dep, dest, price, target) =>
      `${dep} → ${dest} - ${price} was the best price this fortnight. Not quite ${target} yet, but we're watching every day.`,
    (dep, dest, price, target) =>
      `${dep} → ${dest} - ${price} this fortnight, still short of your ${target} mark. Keeping an eye on it.`,
    (dep, dest, price, target) =>
      `${dep} → ${dest} - the lowest we spotted was ${price}. You're after ${target}, so not there yet, but we'll keep checking.`,
    (dep, dest, price, target) =>
      `${dep} → ${dest} - ${price} was as low as it got this fortnight. Your target's ${target}, so close but not quite.`,
  ];

  const watchLines = watches.map((w) => {
    const variant = variants[Math.floor(Math.random() * variants.length)];
    const price = formatMoney(w.cheapestPence, w.currency);
    const target = formatMoney(w.watch.maxPrice, w.currency);
    let line = variant(w.watch.departureCity, w.watch.destinationCity, price, target);

    // Check if price is within 5% of target (but above it) - if so, add a getting close note
    if (w.cheapestPence > w.watch.maxPrice && w.cheapestPence <= w.watch.maxPrice * 1.05) {
      line += " - and this one's getting close to your target, worth checking your dashboard.";
    }

    return line;
  });

  const text = [
    greeting,
    "",
    "Quick update on what Birdie's been finding for you.",
    "",
    watchLines.join("\n"),
    "",
    "Still checking daily. You'll hear from us properly the second one of these hits your number.",
    "",
    "If Birdie's been useful, it'd mean a lot if you told a friend or two about it.",
    "",
    "Thanks for using Birdie.",
    "",
    "Robin",
    "",
    "If you want to support Birdie, you can buy me a coffee https://buymeacoffee.com/getbirdie - totally optional, just appreciated.",
  ].join("\n");

  const watchLinesHtml = watchLines.map((line) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#f4623f;font-family:Fredoka,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-weight:500;">${line}</p>`).join("");

  const html = `<!doctype html>
<html>
  <head>
    <style>
      @font-face {
        font-family: 'Fredoka';
        font-weight: 400;
        font-display: swap;
        src: url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap');
      }
    </style>
  </head>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;">How your watches are going</h1>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              Quick update on what Birdie's been finding for you.
            </p>
            ${watchLinesHtml}
            <p style="margin:24px 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Still checking daily. You'll hear from us properly the second one of these hits your number.
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              If Birdie's been useful, it'd mean a lot if you told a friend or two about it.
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Thanks for using Birdie.
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Robin
            </p>
            <p style="margin:0;font-size:14px;line-height:1.6;color:#8a97a8;">
              If you want to support Birdie, you can <a href="https://buymeacoffee.com/getbirdie" style="color:#3a8ad6;text-decoration:none;font-weight:600;">buy me a coffee</a> - totally optional, just appreciated.
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject: "How your watches are going", html, text };
}

/**
 * Send the fortnightly digest email via Resend.
 *
 * @param {object} args
 * @param {string} args.to           recipient email
 * @param {string|null} args.name    user's first name, if known
 * @param {Array<object>} args.watches array of {watch, cheapestPence, currency}
 */
export async function sendDigestEmail({ to, name, watches }) {
  const { subject, html, text } = buildDigestEmail({ name, watches });

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

/**
 * Build the deals announcement email — a one-off announcement about the new
 * Deals page, with calls to action and subscription benefits highlighted.
 *
 * @param {object} [args]
 * @param {string|null} [args.name]  the user's first name, if known
 * @returns {{ subject: string, html: string, text: string }}
 */
export function buildDealsAnnouncementEmail({ name } = {}) {
  const greeting = name ? `Hey ${name},` : "Hey,";
  const dealsUrl = `${appUrl()}/deals`;

  const subject = "new bit on Birdie: a deals page";

  const text = [
    greeting,
    "",
    "Quick one from me. I've just added a Deals page to Birdie, a place where I'll post genuinely good flight deals as I find them, plus whatever Birdie's own alerts are picking up.",
    "",
    "Here it is: " + dealsUrl,
    "",
    "Good for a little nose around when you fancy going somewhere but have no idea where. As a subscriber you get to see everything on there. Non-subscribers only get a handful. This is no extra cost to you, just a nice thing your subscription already gets you.",
    "",
    "If you wouldn't mind telling a friend or two about Birdie that would mean a lot. Honestly does more for me right now than anything else.",
    "",
    "Thanks for being here.",
    "Robin",
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          ${emailHeader()}
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-family:Fredoka,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;">new bit on Birdie: a deals page</h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              ${greeting}
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Quick one from me. I've just added a Deals page to Birdie, a place where I'll post genuinely good flight deals as I find them, plus whatever Birdie's own alerts are picking up.
            </p>
            <a href="${dealsUrl}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;margin:0 0 24px;">
              Check out the deals
            </a>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Good for a little nose around when you fancy going somewhere but have no idea where. As a subscriber you get to see everything on there. Non-subscribers only get a handful. This is no extra cost to you, just a nice thing your subscription already gets you.
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              If you wouldn't mind telling a friend or two about Birdie that would mean a lot. Honestly does more for me right now than anything else.
            </p>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              Thanks for being here.
            </p>
            <p style="margin:0;font-size:16px;line-height:1.6;color:#566579;">
              Robin
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/**
 * Send the deals announcement email via Resend.
 *
 * @param {object} args
 * @param {string} args.to           recipient email
 * @param {string|null} [args.name]  the user's first name, if known
 */
export async function sendDealsAnnouncementEmail({ to, name = null }) {
  const { subject, html, text } = buildDealsAnnouncementEmail({ name });

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html,
    text,
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}
