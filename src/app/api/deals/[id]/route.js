import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";

// PATCH /api/deals/[id] - update a deal (admin only)
export async function PATCH(request, { params }) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;
  if (!adminId || userId !== adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = params;
  const body = await request.json();

  const deal = await prisma.featuredDeal.update({
    where: { id },
    data: {
      ...(body.departureCity && { departureCity: body.departureCity }),
      ...(body.departureIata && { departureIata: body.departureIata.toUpperCase() }),
      ...(body.departureAirportName && { departureAirportName: body.departureAirportName }),
      ...(body.destinationCity && { destinationCity: body.destinationCity }),
      ...(body.destinationIata && { destinationIata: body.destinationIata.toUpperCase() }),
      ...(body.destinationAirportName && { destinationAirportName: body.destinationAirportName }),
      ...(body.airline && { airline: body.airline }),
      ...(body.outboundDate && { outboundDate: new Date(body.outboundDate) }),
      ...(body.outboundTime !== undefined && { outboundTime: body.outboundTime }),
      ...(body.returnDate !== undefined && { returnDate: body.returnDate ? new Date(body.returnDate) : null }),
      ...(body.returnTime !== undefined && { returnTime: body.returnTime }),
      ...(body.pricePence && { pricePence: parseInt(body.pricePence) }),
      ...(body.tripType && { tripType: body.tripType }),
      ...(body.note !== undefined && { note: body.note }),
      ...(body.directAirlineUrl !== undefined && { directAirlineUrl: body.directAirlineUrl }),
      ...(body.visibility && { visibility: body.visibility }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  });

  return NextResponse.json(deal);
}

// GET /api/deals/[id] - fetch a single deal (admin)
export async function GET(request, { params }) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;
  if (!adminId || userId !== adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = params;
  const deal = await prisma.featuredDeal.findUnique({ where: { id } });

  if (!deal) {
    return NextResponse.json({ error: "Deal not found" }, { status: 404 });
  }

  return NextResponse.json(deal);
}

// DELETE /api/deals/[id] - permanently delete a deal (admin only)
export async function DELETE(request, { params }) {
  const { userId } = await auth();
  const adminId = process.env.ADMIN_USER_ID;
  if (!adminId || userId !== adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { id } = params;

  const deal = await prisma.featuredDeal.delete({
    where: { id },
  });

  return NextResponse.json({ success: true, deal });
}
