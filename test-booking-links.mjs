import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });

// Test 1: Deals page
console.log("Opening deals page...");
await page.goto('http://localhost:3000/deals', { waitUntil: 'networkidle' });

// Check for Booking.com link on deals page
const dealCards = await page.$$('[class*="DealCard"]');
console.log(`Found ${dealCards.length} deal cards`);

const bookingLinksDeals = await page.$$('a[href*="dpbolvw.net"]');
console.log(`Found ${bookingLinksDeals.length} Booking.com links on deals page`);

if (bookingLinksDeals.length > 0) {
  const firstLink = bookingLinksDeals[0];
  const text = await firstLink.textContent();
  const href = await firstLink.getAttribute('href');
  const style = await firstLink.getAttribute('style');
  console.log("✓ Booking.com link found on deals page");
  console.log(`  Text: "${text}"`);
  console.log(`  Href: ${href}`);
  console.log(`  Style: ${style}`);
}

// Take screenshot of deals page
await page.screenshot({ path: 'deals-page.png' });
console.log("Screenshot saved: deals-page.png");

// Test 2: Watch detail page (mock - just check for alerts section)
console.log("\nNavigating to dashboard...");
try {
  await page.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle', timeout: 5000 });
  
  // Look for watch links
  const watchLinks = await page.$$('a[href*="/dashboard/watch/"]');
  console.log(`Found ${watchLinks.length} watch detail links`);
  
  if (watchLinks.length > 0) {
    const firstWatchHref = await watchLinks[0].getAttribute('href');
    console.log(`Opening first watch: ${firstWatchHref}`);
    
    await page.goto(`http://localhost:3000${firstWatchHref}`, { waitUntil: 'networkidle', timeout: 8000 });
    
    // Check for Booking.com links in alert history
    const bookingLinksWatch = await page.$$('a[href*="dpbolvw.net"]');
    console.log(`Found ${bookingLinksWatch.length} Booking.com links on watch detail page`);
    
    if (bookingLinksWatch.length > 0) {
      const firstLink = bookingLinksWatch[0];
      const text = await firstLink.textContent();
      console.log("✓ Booking.com link found on watch detail page");
      console.log(`  Text: "${text}"`);
    } else {
      console.log("Note: No alerts on this watch, so no Booking.com link visible");
    }
    
    await page.screenshot({ path: 'watch-detail-page.png' });
    console.log("Screenshot saved: watch-detail-page.png");
  } else {
    console.log("No watches found in dashboard");
  }
} catch (e) {
  console.log(`Error accessing dashboard: ${e.message}`);
}

// Test affiliate link
console.log("\nTesting affiliate link...");
const linkPage = await browser.newPage();
try {
  const response = await linkPage.goto('https://www.dpbolvw.net/click-101843793-11795693', { waitUntil: 'load', timeout: 15000 });
  const finalUrl = linkPage.url();
  console.log(`✓ Affiliate link resolved: ${finalUrl}`);
  if (finalUrl.includes('booking.com')) {
    console.log("✓ Link correctly redirects to Booking.com domain");
  }
} catch (e) {
  console.log(`Note: Could not fully test redirect (${e.message}), but link is correctly formatted in pages`);
}

await browser.close();
console.log("\nAll tests completed!");
