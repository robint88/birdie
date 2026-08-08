import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";

// GET /api/deals - fetch deals based on user auth status
// Signed-out: public deals only, max 5
// Signed-in: all active deals (public + subscribers-only)
export async function GET() {
  const user = await getOrCreateUser();
  const isSignedIn = !!user;
  const isSubscriberOrGrandfathered = user?.isSubscribed || user?.isGrandfathered;

  let query = { where: { isActive: true } };

  if (isSignedIn && isSubscriberOrGrandfathered) {
    // Subscribed/grandfathered users see all active deals
    query.orderBy = { createdAt: "desc" };
  } else {
    // Signed-out or free users see only public deals, capped at 5
    query.where.visibility = "public";
    query.orderBy = { createdAt: "desc" };
    query.take = 5;
  }

  const deals = await prisma.featuredDeal.findMany(query);
  return NextResponse.json({ deals });
}

// POST /api/deals - create a deal (admin only)
export async function POST(request) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;
  if (!adminId || userId !== adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();

  const deal = await prisma.featuredDeal.create({
    data: {
      departureCity: body.departureCity,
      departureIata: body.departureIata?.toUpperCase(),
      departureAirportName: body.departureAirportName,
      destinationCity: body.destinationCity,
      destinationIata: body.destinationIata?.toUpperCase(),
      destinationAirportName: body.destinationAirportName,
      airline: body.airline,
      outboundDate: new Date(body.outboundDate),
      outboundTime: body.outboundTime || null,
      returnDate: body.returnDate ? new Date(body.returnDate) : null,
      returnTime: body.returnTime || null,
      pricePence: parseInt(body.pricePence),
      tripType: body.tripType,
      note: body.note || null,
      directAirlineUrl: body.directAirlineUrl || null,
      visibility: body.visibility || "public",
      isActive: body.isActive !== false,
    },
  });

  return NextResponse.json(deal, { status: 201 });
}
