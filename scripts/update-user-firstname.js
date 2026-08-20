// Quick utility to update a user's firstName in the database
import { prisma } from "../src/lib/prisma.js";

const email = process.argv[2] || "robinturnerweb@gmail.com";
const firstName = process.argv[3] || "Robin";

try {
  // First find the user by email
  const user = await prisma.user.findFirst({
    where: { email },
  });

  if (!user) {
    console.error(`❌ User with email ${email} not found`);
    process.exit(1);
  }

  // Then update by ID
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { firstName },
  });
  console.log(
    `✅ Updated user ${email} with firstName: ${firstName}`
  );
  console.log(`User ID: ${updated.id}`);
  process.exit(0);
} catch (err) {
  console.error(`❌ Error: ${err.message}`);
  process.exit(1);
}
