import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../app/generated/prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run admin:promote -- admin@example.com");
const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.user.update({ where: { email }, data: { role: "admin" }, select: { email: true, role: true } });
  console.log(`${user.email} now has the ${user.role} role.`);
}

main().finally(async () => prisma.$disconnect());
