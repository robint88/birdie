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
// the app is built — if you change it in Vercel you must REDEPLOY for emails to
// pick it up. Locally, .env should set it to http://localhost:3000.
function appUrl() {
  const raw = process.env.NEXT_PUBLIC_APP_URL;
  if (raw && raw.trim()) {
    return raw.trim().replace(/\/+$/, ""); // drop any trailing slash
  }

  // Missing/empty — fall back LOUDLY rather than silently shipping a bad link.
  // localhost is fine for local dev; in production use an obviously-broken host
  // so a misconfigured link is impossible to miss in testing.
  if (process.env.NODE_ENV === "production") {
    console.error(
      "NEXT_PUBLIC_APP_URL is not set at build time — email links will be broken. " +
        "Set it in Vercel and redeploy."
    );
    return "https://app-url-not-configured.invalid";
  }
  return "http://localhost:3000";
}

/**
 * Build the price-drop alert email. Deliberately MINIMAL: destination + price +
 * a prompt to log in. It intentionally omits airline, flight numbers, times,
 * dates and every other flight specific — those live only on the platform, to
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
    `Good news — we found a flight to ${dest} for ${price}, below your target.`,
    ``,
    `Log in to Birdie to see the full flight details — airline, times and dates:`,
    link,
    ``,
    `— Birdie`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#3a8ad6,#2b6fb5);padding:28px 32px;">
            <span style="color:#ffffff;font-size:20px;font-weight:700;">🐦 Birdie</span>
          </td></tr>
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;color:#566579;font-size:14px;">The price is right</p>
            <h1 style="margin:0 0 16px;font-size:26px;line-height:1.2;">
              ${dest} for <span style="color:#f4623f;">${price}</span>
            </h1>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              We found a flight to <strong>${dest}</strong> below your target
              price. Log in to Birdie to see the full details — airline, times
              and dates — and to keep watching for something even cheaper.
            </p>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              See the flight on Birdie
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              Prices move fast — log in to see the specifics while they last.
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
    `Welcome to Birdie — flight price alerts without the faff.`,
    ``,
    `Here's the idea: pick a destination, a rough travel date and the most you'd`,
    `happily pay. Birdie checks fares every day and emails you the moment they`,
    `drop below your target — so you can stop refreshing tabs.`,
    ``,
    `Set up your first watch here:`,
    link,
    ``,
    `Happy travels,`,
    `— Birdie`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#3a8ad6,#2b6fb5);padding:28px 32px;">
            <span style="color:#ffffff;font-size:20px;font-weight:700;">🐦 Birdie</span>
          </td></tr>
          <tr><td style="padding:32px;">
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;">Welcome aboard!</h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#566579;">
              ${greeting} thanks for joining Birdie — flight price alerts without
              the faff.
            </p>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              Pick a destination, a rough travel date and the most you'd happily
              pay. We'll check fares every day and email you the moment they drop
              below your target — no more refreshing tabs.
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
    `Hi,`,
    ``,
    `We checked for flights on ${route} 5 times but didn't find any matching your`,
    `dates and flexibility. To avoid wasting searches, we've paused this watch.`,
    ``,
    `Here's what you can try:`,
    `• Double-check your airports — maybe one is less busy than expected`,
    `• Widen your travel dates or flexibility window`,
    `• Look for flights at nearby airports`,
    ``,
    `When you've made changes, log in to reactivate the watch:`,
    link,
    ``,
    `— Birdie`,
  ].join("\n");

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#fdfbf7;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d3d;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px;box-shadow:0 10px 40px -12px rgba(43,111,181,0.25);overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#3a8ad6,#2b6fb5);padding:28px 32px;">
            <span style="color:#ffffff;font-size:20px;font-weight:700;">🐦 Birdie</span>
          </td></tr>
          <tr><td style="padding:32px;">
            <p style="margin:0 0 8px;color:#566579;font-size:14px;">Watch paused</p>
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;">
              No flights found on ${route}
            </h1>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              After 5 checks, we haven't found any flights matching your dates
              and flexibility. To save API calls, we've paused this watch.
            </p>
            <p style="margin:0 0 16px;font-size:14px;font-weight:600;color:#1f2d3d;">
              Try these steps:
            </p>
            <ul style="margin:0 0 24px;padding-left:20px;font-size:14px;line-height:1.6;color:#566579;">
              <li>Double-check your airports — maybe one is less busy</li>
              <li>Widen your travel dates or flexibility window</li>
              <li>Look for flights at nearby airports</li>
            </ul>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              Review your watch
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              When you make changes, log in to reactivate the watch.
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
