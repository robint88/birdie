import { NextResponse } from "next/server";
import { suggestPlaces, isMockEnabled } from "@/lib/duffel";
import { filterMockPlaces } from "@/lib/airports";

// GET /api/places?query=... - proxies Duffel's Place Suggestions API so the
// Duffel token stays server-side. Returns { places: [...] } (airports + cities).
// In mock mode (MOCK_FLIGHTS) it serves the small local list instead, so the
// autocomplete works without a Duffel token. Auth-gated via middleware.
export async function GET(request) {
  const query =
    new URL(request.url).searchParams.get("query")?.trim() ?? "";

  // Duffel wants at least a couple of characters; avoid pointless calls.
  if (query.length < 2) {
    return NextResponse.json({ places: [] });
  }

  try {
    const places = isMockEnabled()
      ? filterMockPlaces(query)
      : await suggestPlaces(query);
    return NextResponse.json({ places });
  } catch (err) {
    return NextResponse.json(
      { error: "Place lookup failed. Please try again.", detail: err.message },
      { status: 502 }
    );
  }
}
