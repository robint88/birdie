import { NextResponse } from "next/server";
import { checkHouseRoutes } from "@/lib/checkWatches";
import { isCronAuthorized } from "@/lib/cronAuth";

// Daily log-only sweep of the seeded HOUSE ROUTES only. Runs in its own cron
// invocation, separate from user watches, so its call volume/latency is fully
// walled off from user alerts. Secret-gated (see cronAuth).
export const dynamic = "force-dynamic";
export const maxDuration = 60; // seconds (Vercel function cap)

async function handle(request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = new Date();
  try {
    const { summary, results } = await checkHouseRoutes();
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
