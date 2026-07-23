import { NextResponse } from "next/server";
import { checkAllWatches } from "@/lib/checkWatches";

// This route runs the daily price sweep. It is NOT behind Clerk (see
// src/middleware.js) — instead it requires a shared secret so only Vercel Cron
// (or you, manually) can trigger it.
//
// Vercel Cron automatically sends `Authorization: Bearer $CRON_SECRET` when the
// CRON_SECRET env var is set. For manual/local runs you can also pass
// `x-cron-secret: <secret>`.
export const dynamic = "force-dynamic";
export const maxDuration = 60; // seconds (Vercel function cap for the sweep)

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false; // fail closed if unconfigured
  const auth = request.headers.get("authorization");
  const custom = request.headers.get("x-cron-secret");
  return auth === `Bearer ${secret}` || custom === secret;
}

async function handle(request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = new Date();
  try {
    const { summary, results } = await checkAllWatches();
    return NextResponse.json({
      ok: true,
      ranAt: started.toISOString(),
      summary,
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message },
      { status: 500 }
    );
  }
}

// Vercel Cron issues GET; allow POST too for manual curl testing.
export async function GET(request) {
  return handle(request);
}

export async function POST(request) {
  return handle(request);
}
