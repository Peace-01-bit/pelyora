import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/app/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { pelyoraPrisma?: PrismaClient };

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is missing. Add your Neon pooled connection string to .env.local.");
  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.pelyoraPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.pelyoraPrisma = prisma;
