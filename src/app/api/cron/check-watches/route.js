import { NextResponse } from "next/server";
import { checkUserWatches } from "@/lib/checkWatches";
import { isCronAuthorized } from "@/lib/cronAuth";

// Daily sweep of REAL user watches (the alerting path). House routes run in a
// separate cron (see /api/cron/check-house-routes) so their load can never
// delay or break user alerts. Secret-gated (see cronAuth).
export const dynamic = "force-dynamic";
export const maxDuration = 300; // seconds - Fluid Compute cap on Hobby (was 60)

async function handle(request) {
  // Log every invocation BEFORE auth, so "did the cron fire?" is answerable from
  // logs alone - a 401 line still proves Vercel triggered it (vs. never firing).
  console.log(`[cron] check-watches invoked (${request.method}) ${new Date().toISOString()}`);
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = new Date();
  try {
    const { summary, results } = await checkUserWatches();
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

// Vercel Cron issues GET; allow POST too for manual curl testing.
export async function GET(request) {
  return handle(request);
}

export async function POST(request) {
  return handle(request);
}
