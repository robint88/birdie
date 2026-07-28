import { NextResponse } from "next/server";
import { checkHouseRoutes } from "@/lib/checkWatches";
import { isCronAuthorized } from "@/lib/cronAuth";

// Daily log-only sweep of the seeded HOUSE ROUTES only. Runs in its own cron
// invocation, separate from user watches, so its call volume/latency is fully
// walled off from user alerts. Secret-gated (see cronAuth).
export const dynamic = "force-dynamic";
export const maxDuration = 300; // seconds - Fluid Compute cap on Hobby (was 60)

async function handle(request) {
  // Log every invocation BEFORE auth, so "did the cron fire?" is answerable from
  // logs alone - a 401 line still proves Vercel triggered it (vs. never firing).
  console.log(`[cron] check-house-routes invoked (${request.method}) ${new Date().toISOString()}`);
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Optional ?batch=N to run a specific slice (scheduled cron omits it and lets
  // the batch rotate by date). Ignored if not a valid integer.
  const batchParam = new URL(request.url).searchParams.get("batch");
  const parsed = Number(batchParam);
  const opts =
    batchParam != null && batchParam !== "" && Number.isInteger(parsed)
      ? { batchIndex: parsed }
      : {};

  const started = new Date();
  try {
    const { summary, results } = await checkHouseRoutes(opts);
    return NextResponse.json({
      ok: true,
      ranAt: started.toISOString(),
      summary,
      results,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function GET(request) {
  return handle(request);
}

export async function POST(request) {
  return handle(request);
}
