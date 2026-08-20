import { buildDealsAnnouncementEmail } from "../src/lib/email.js";

const email = buildDealsAnnouncementEmail({ name: "Robin" });

console.log("\n✅ EMAIL VERIFICATION");
console.log("====================");
console.log(`\nSubject: ${email.subject}`);

// Extract the URL from the email
const urlMatch = email.html.match(/href="([^"]*deals[^"]*)"/);
const foundUrl = urlMatch ? urlMatch[1] : "NOT FOUND";

console.log(`\nButton URL in email: ${foundUrl}`);

// Also check text version
const textUrl = email.text.match(/https?:\/\/[^\s]+/);
const foundTextUrl = textUrl ? textUrl[0] : "NOT FOUND";
console.log(`Text version URL: ${foundTextUrl}`);

if (foundUrl.includes("localhost")) {
  console.log("\n📝 NOTE: Dev environment uses localhost (expected)");
  console.log("   Production will use: https://www.getbirdie.uk/deals");
} else if (foundUrl.includes("www.getbirdie.uk")) {
  console.log("\n✅ CORRECT: Production domain detected!");
}
