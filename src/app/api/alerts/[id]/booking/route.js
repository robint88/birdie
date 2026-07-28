import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";

export async function PATCH(request, { params }) {
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { bookingConfirmed, bookingReference } = await request.json();

  if (!Number.isBoolean(bookingConfirmed)) {
    return NextResponse.json(
      { error: "bookingConfirmed must be a boolean" },
      { status: 400 }
    );
  }

  try {
    // Verify the alert belongs to this user's watch
    const alert = await prisma.alert.findUnique({
      where: { id },
      include: { watch: true },
    });

    if (!alert) {
      return NextResponse.json({ error: "Alert not found" }, { status: 404 });
    }

    if (alert.watch.userId !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Update the alert with booking confirmation
    const updated = await prisma.alert.update({
      where: { id },
      data: {
        bookingConfirmed,
        bookingReference: bookingConfirmed ? (bookingReference || null) : null,
        bookingConfirmedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, alert: updated });
  } catch (err) {
    console.error(`[api] alert ${id} booking update failed: ${err.message}`);
    return NextResponse.json(
      { error: "Failed to update booking confirmation" },
      { status: 500 }
    );
  }
}
