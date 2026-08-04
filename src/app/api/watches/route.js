import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";
import { validateWatchInput } from "@/lib/validation";

// GET /api/watches - list the signed-in user's watches, newest first.
export async function GET() {
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const watches = await prisma.watch.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ watches });
}

// POST /api/watches - create a new watch for the signed-in user.
export async function POST(request) {
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  // Gate watch creation: user must be subscribed or grandfathered in (existing user).
  if (!user.isSubscribed && !user.isGrandfathered) {
    return NextResponse.json(
      { error: "Create a subscription to make new watches" },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { data, error } = validateWatchInput(body);
  if (error) {
    return NextResponse.json({ error }, { status: 422 });
  }

  const watch = await prisma.watch.create({
    data: { ...data, userId: user.id, status: "active" },
  });

  return NextResponse.json({ watch }, { status: 201 });
}
