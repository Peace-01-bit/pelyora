import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../app/generated/prisma/client";
import { initialProducts } from "../app/lib/initial-products";

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.product.createMany({ data: initialProducts, skipDuplicates: true });
  console.log("Pelyora sample perfumes are ready.");
}

main().finally(async () => prisma.$disconnect());
