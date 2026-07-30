import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const count = await db.alert.count({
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
