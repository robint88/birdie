import { prisma } from "../src/lib/prisma.js";

try {
  const totalUsers = await prisma.user.count();
  const withFirstName = await prisma.user.count({
    where: { firstName: { not: null } },
  });
  const withoutFirstName = totalUsers - withFirstName;

  console.log(`\n📊 Email Send Impact Analysis`);
  console.log(`=============================`);
  console.log(`Total users: ${totalUsers}`);
  console.log(`Users with firstName set: ${withFirstName}`);
  console.log(`Users who got "Hey user,": ${withoutFirstName}`);
  console.log(`\nPercentage affected: ${((withoutFirstName / totalUsers) * 100).toFixed(1)}%`);

  process.exit(0);
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
