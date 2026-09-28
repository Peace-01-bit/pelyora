import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../app/generated/prisma-v2/client";
import { initialProducts } from "../app/lib/initial-products";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is missing. Add your Neon pooled connection string before seeding.");
const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.product.createMany({ data: initialProducts, skipDuplicates: true });
  await prisma.catalogState.upsert({ where: { id: "main" }, create: { id: "main", seededAt: new Date() }, update: { seededAt: new Date() } });
  console.log("Pelyora sample perfumes are ready.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
