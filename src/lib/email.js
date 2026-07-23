import { Resend } from "resend";
import { formatMoney, formatDate } from "@/lib/format";

// Lazily construct the Resend client so importing this module never throws when
// the key is absent (e.g. during build). Callers get a clear error at send time.
function client() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  return new Resend(key);
}

function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

/**
 * Send the "we found it" price-drop alert.
 *
 * @param {object} args
 * @param {string} args.to               recipient email
 * @param {object} args.watch            the Watch row (for cities, currency, id)
 * @param {number} args.pricePence       fare found, in pence
 * @param {Date|string} args.flightDate  outbound departure date of the found fare
 * @param {Date|string|null} [args.returnDate]  return departure date (round trips)
 */
export async function sendAlertEmail({
  to,
  watch,
  pricePence,
  flightDate,
  returnDate = null,
}) {
  const price = formatMoney(pricePence, watch.currency);
  const dest = watch.destinationCity;
  const link = `${appUrl()}/dashboard/watch/${watch.id}`;
  const subject = `🐦 Found it — ${dest} for ${price}`;

  const { data, error } = await client().emails.send({
    from: process.env.EMAIL_FROM || "Birdie <alerts@birdie.app>",
    to,
    subject,
    html: alertHtml({ watch, price, flightDate, returnDate, link }),
    text: alertText({ watch, price, flightDate, returnDate, link }),
  });

  if (error) {
    throw new Error(`Resend failed: ${error.message || JSON.stringify(error)}`);
  }
  return data;
}

function alertText({ watch, price, flightDate, returnDate, link }) {
  return [
    `Good news — a flight to ${watch.destinationCity} just dropped to ${price}.`,
    ``,
    `${watch.departureCity} -> ${watch.destinationCity}`,
    `Departing around ${formatDate(flightDate)}`,
    returnDate ? `Returning around ${formatDate(returnDate)}` : null,
    `Under your target of ${formatMoney(watch.maxPrice, watch.currency)}.`,
    ``,
    `See the details and keep watching: ${link}`,
    ``,
    `— Birdie`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function alertHtml({ watch, price, flightDate, returnDate, link }) {
  return `<!doctype html>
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
              ${watch.destinationCity} for <span style="color:#f4623f;">${price}</span>
            </h1>
            <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#566579;">
              A flight from <strong>${watch.departureCity}</strong> to
              <strong>${watch.destinationCity}</strong>, departing around
              <strong>${formatDate(flightDate)}</strong>${
                returnDate
                  ? ` and returning around <strong>${formatDate(returnDate)}</strong>`
                  : ""
              }, just dropped below your
              target of ${formatMoney(watch.maxPrice, watch.currency)}.
            </p>
            <a href="${link}" style="display:inline-block;background:#ff7a5c;color:#ffffff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px;">
              Log in to see details
            </a>
            <p style="margin:24px 0 0;font-size:13px;color:#8a97a8;">
              Booking isn't available in Birdie yet — log in and grab it with your
              favourite airline or agent. We'll keep watching if you want an even
              better price.
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:12px;color:#8a97a8;">Birdie · flight price alerts</p>
      </td></tr>
    </table>
  </body>
</html>`;
}
