import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const count = await prisma.alert.count({
      where: {
        isRead: false,
        watch: {
          userId,
        },
      },
    });

    return Response.json({ count });
  } catch (error) {
    console.error("Error fetching unread alert count:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
