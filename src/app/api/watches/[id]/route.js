import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth";

// Fetch a watch and confirm it belongs to the given user. Returns null if it
// doesn't exist or isn't theirs (we don't distinguish, to avoid leaking ids).
async function ownedWatch(watchId, userId) {
  const watch = await prisma.watch.findFirst({
    where: { id: watchId, userId },
  });
  return watch;
}

// GET /api/watches/:id — a single watch plus its alert history.
export async function GET(_request, { params }) {
  const { id } = await params;
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const watch = await prisma.watch.findFirst({
    where: { id, userId: user.id },
    include: { alerts: { orderBy: { emailedAt: "desc" } } },
  });

  if (!watch) {
    return NextResponse.json({ error: "Watch not found" }, { status: 404 });
  }

  return NextResponse.json({ watch });
}

// PATCH /api/watches/:id — status transitions via { action }.
//   pause  -> stop checking
//   resume -> start checking again
//   reset  -> after an alert, keep watching for an even better price
export async function PATCH(request, { params }) {
  const { id } = await params;
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const existing = await ownedWatch(id, user.id);
  if (!existing) {
    return NextResponse.json({ error: "Watch not found" }, { status: 404 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const actions = {
    pause: { status: "paused" },
    resume: { status: "active" },
    reset: { status: "active" },
  };
  const update = actions[body?.action];
  if (!update) {
    return NextResponse.json(
      { error: "Unknown action. Use pause, resume, or reset." },
      { status: 400 }
    );
  }

  const watch = await prisma.watch.update({ where: { id }, data: update });
  return NextResponse.json({ watch });
}

// DELETE /api/watches/:id — remove a watch (and its alerts, via cascade).
export async function DELETE(_request, { params }) {
  const { id } = await params;
  const user = await getOrCreateUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const existing = await ownedWatch(id, user.id);
  if (!existing) {
    return NextResponse.json({ error: "Watch not found" }, { status: 404 });
  }

  await prisma.watch.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
