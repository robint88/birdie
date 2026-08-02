import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { userId: clerkId } = await auth();
  if (!clerkId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Look up internal database User by Clerk ID
    const user = await prisma.user.findUnique({
      where: { clerkId },
    });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    // Query alerts using the internal database user ID
    const count = await prisma.alert.count({
      where: {
        isRead: false,
        watch: {
          userId: user.id,
        },
      },
    });

    return Response.json({ count });
  } catch (error) {
    console.error("Error fetching unread alert count:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
