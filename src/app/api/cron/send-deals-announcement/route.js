import { NextResponse } from "next/server";
import { sendDealsAnnouncements } from "@/lib/sendDealsAnnouncements";
import { isCronAuthorized } from "@/lib/cronAuth";

// One-off deals announcement cron: sends announcement to all users about the new Deals page
export const dynamic = "force-dynamic";
export const maxDuration = 300; // seconds

async function handle(request) {
  console.log(
    `[cron] send-deals-announcement invoked (${request.method}) ${new Date().toISOString()}`
  );
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const testEmail = url.searchParams.get("testEmail");

  if (testEmail) {
    console.log(
      `[cron] send-deals-announcement TEST MODE: restricting to ${testEmail}`
    );
  }

  const started = new Date();
  try {
    const results = await sendDealsAnnouncements({ testEmail });
    return NextResponse.json({
      ok: true,
      ranAt: started.toISOString(),
      testMode: testEmail ? true : false,
      ...results,
    });
  } catch (err) {
    console.error(`[cron] send-deals-announcement failed: ${err.message}`);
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
