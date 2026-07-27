# Render Cron Job: Birdie check-watches trigger

This tiny script triggers the main Birdie app's `check-watches` endpoint hourly via Render Cron Jobs.

**Why separate?** Keeping cron logic out of the main Next.js app means:
- Render and Vercel crons can coexist without conflict
- Easy to disable/swap cron sources
- Clear, auditable trigger path

## How it works

1. **Script** (`check-watches-cron.js`): POSTs to `https://www.getbirdie.uk/api/cron/check-watches` with `Authorization: Bearer {CRON_SECRET}`
2. **Render Cron**: runs this script on schedule (recommended: `0 * * * *` = hourly)
3. **Main app**: receives request, validates auth, runs user watch checks

## Environment variables (set in Render dashboard)

- `BIRDIE_URL` — e.g., `https://www.getbirdie.uk` (NO trailing slash)
- `CRON_SECRET` — same value as deployed in main Birdie app

## Render Cron Setup

### Step 1: Connect to GitHub/GitLab
1. In Render dashboard, click **New** → **Cron Job**
2. Select **GitHub** (or GitLab/manual if you prefer)
3. Select this repo, and **leave branch as `main`**

### Step 2: Configure the Cron Job
- **Name**: `birdie-check-watches`
- **Repository**: `your-user/your-repo`
- **Branch**: `main`
- **Root Directory**: `render-cron` ← important! tells Render to use this folder
- **Build Command**: `npm install`
- **Start Command**: `npm start` (or directly `node check-watches-cron.js`)
- **Cron Schedule**: `0 * * * *` (hourly at minute 0)

### Step 3: Add Environment Variables (in Render dashboard)
1. Scroll to **Environment** section
2. Add:
   - `BIRDIE_URL` = `https://www.getbirdie.uk`
   - `CRON_SECRET` = *(paste the same value as in your main app)*
3. Click **Create Cron Job**

### Step 4: Verify
1. Click into the cron job detail page
2. Click **Trigger Cron Job** (or wait for the next scheduled run)
3. Check **Logs** — you should see:
   ```
   [2025-...] Triggering https://www.getbirdie.uk/api/cron/check-watches
   [2025-...] Status: 200
   [2025-...] Response: {"ok":true,...}
   ```

## Next: Disable Vercel Cron (after confirming Render is stable)

Once this is working reliably for 1–2 cycles:
1. Remove the `check-watches` cron from Vercel dashboard (Integrations → Cron Jobs)
2. OR disable it by not deploying a vercel.json with that route
3. Monitor logs to ensure Render is handling all checks

## Troubleshooting

- **Status 401**: CRON_SECRET doesn't match the main app's value
- **Status 500**: The main app's check-watches endpoint errored; check main app logs
- **Render logs show connection refused**: BIRDIE_URL is wrong or main app is down
- **Script never runs**: Double-check cron schedule syntax (use `0 * * * *` for hourly)

## Notes

- This script has zero dependencies (uses native `fetch`)
- If `BIRDIE_URL` or `CRON_SECRET` is missing, it exits with code 1 (Render will retry)
- Logs timestamp every request (the main app also logs at its end, so you get a full picture)
