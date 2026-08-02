import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req, { params }) {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = params;

  try {
    // Look up internal database User by Clerk ID
    const user = await prisma.user.findUnique({
      where: { clerkId },
    });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const alert = await prisma.alert.findUnique({
      where: { id },
      include: { watch: true },
    });

    if (!alert) {
      return Response.json({ error: "Alert not found" }, { status: 404 });
    }

    // Compare using internal database user ID
    if (alert.watch.userId !== user.id) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const updated = await prisma.alert.update({
      where: { id },
      data: { isRead: true },
    });

    return Response.json({ success: true, alert: updated });
  } catch (error) {
    console.error("Error marking alert as read:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
