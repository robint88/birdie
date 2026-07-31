import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req, { params }) {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = params;

  try {
    const alert = await prisma.alert.findUnique({
      where: { id },
      include: { watch: true },
    });

    if (!alert) {
      return Response.json({ error: "Alert not found" }, { status: 404 });
    }

    if (alert.watch.userId !== userId) {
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
