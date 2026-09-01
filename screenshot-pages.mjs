import { chromium } from 'playwright';
import { writeFileSync } from 'fs';

const browser = await chromium.launch();
const context = await browser.createBrowserContext();
const page = await context.newPage({ viewport: { width: 1200, height: 900 } });

// Navigate to deals page
await page.goto('http://localhost:3000/deals', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'deals-screenshot.png' });
console.log('✓ Deals page screenshot saved');

// Check for Booking.com buttons on deals page
const bookingButtonsDeals = await page.$$('a[href*="dpbolvw.net"]');
console.log(`✓ Found ${bookingButtonsDeals.length} Booking.com links on deals page`);

if (bookingButtonsDeals.length > 0) {
  const firstButton = bookingButtonsDeals[0];
  const bgColor = await firstButton.evaluate(el => el.style.backgroundColor);
  const text = await firstButton.textContent();
  const href = await firstButton.getAttribute('href');
  console.log(`  Button text: "${text.trim()}"`);
  console.log(`  Background color: ${bgColor}`);
  console.log(`  Href: ${href}`);
}

// Close browser
await browser.close();
console.log('✓ Screenshots generated successfully');
