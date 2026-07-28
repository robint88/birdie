import { NextResponse } from "next/server";
import { sendDigestEmails } from "@/lib/sendDigests";
import { isCronAuthorized } from "@/lib/cronAuth";

// Fortnightly digest cron: sends a "still watching" status update to every user
// with active watches that have price history in the last 14 days.
export const dynamic = "force-dynamic";
export const maxDuration = 300; // seconds

async function handle(request) {
  console.log(`[cron] send-digests invoked (${request.method}) ${new Date().toISOString()}`);
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = new Date();
  try {
    const results = await sendDigestEmails();
    return NextResponse.json({
      ok: true,
      ranAt: started.toISOString(),
      ...results,
    });
  } catch (err) {
    console.error(`[cron] send-digests failed: ${err.message}`);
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
