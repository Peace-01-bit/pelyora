import { config } from "dotenv";
config({ path: ".env.local" });

import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../app/generated/prisma-v2/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run admin:promote -- admin@example.com");
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is missing. Add your Neon pooled connection string to .env.local first.");
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existingUser = await prisma.user.findUnique({ where: { email }, select: { email: true } });
  if (!existingUser) throw new Error(`No account was found for ${email}. Register at /account first, then run this command again.`);
  const user = await prisma.user.update({ where: { email }, data: { role: "admin" }, select: { email: true, role: true } });
  console.log(`${user.email} now has the ${user.role} role. Sign in at /admin using the password set during registration.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
