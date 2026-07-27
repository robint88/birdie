#!/usr/bin/env node
// Trigger Birdie's check-watches endpoint via HTTP.
// Env: BIRDIE_URL (e.g. https://www.getbirdie.uk) and CRON_SECRET
const url = `${process.env.BIRDIE_URL}/api/cron/check-watches`;
const secret = process.env.CRON_SECRET;

if (!secret) {
  console.error("CRON_SECRET not set");
  process.exit(1);
}

console.log(`[${new Date().toISOString()}] Triggering ${url}`);

const response = await fetch(url, {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${secret}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({}),
});

const body = await response.text();
console.log(`[${new Date().toISOString()}] Status: ${response.status}`);
if (body) console.log(`[${new Date().toISOString()}] Response: ${body}`);

if (!response.ok) {
  process.exit(1);
}
