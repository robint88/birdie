import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { sendWelcomeEmail } from "@/lib/email";

// Resolve the Birdie User row for the currently signed-in Clerk user, creating
// it on first sight. We key on Clerk's user id and keep the email in sync.
// Returns null if there is no signed-in user.
//
// First creation doubles as our "just signed up" signal - we fire a one-time
// welcome email here (best-effort; never blocks or breaks the page). Because a
// row is only ever created once per clerkId, the welcome can't be sent twice.
export async function getOrCreateUser() {
  const { userId } = await auth();
  if (!userId) return null;

  const clerkUser = await currentUser();
  const email =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses?.[0]?.emailAddress ??
    "";

  const existing = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (existing) {
    // Keep the email in sync if it changed in Clerk.
    if (email && email !== existing.email) {
      return prisma.user.update({
        where: { clerkId: userId },
        data: { email },
      });
    }
    return existing;
  }

  // First sighting of this user - create the row and welcome them.
  try {
    const user = await prisma.user.create({
      data: { clerkId: userId, email, firstName: clerkUser?.firstName ?? null },
    });
    if (email) {
      try {
        await sendWelcomeEmail({ to: email, name: clerkUser?.firstName ?? null });
      } catch (err) {
        // Don't let a mail hiccup (or missing RESEND key locally) break signup.
        console.warn("Welcome email failed:", err.message);
      }
    }
    return user;
  } catch (err) {
    // A concurrent request already created the row - just return it, and don't
    // send a second welcome email.
    if (err.code === "P2002") {
      return prisma.user.findUnique({ where: { clerkId: userId } });
    }
    throw err;
  }
}
