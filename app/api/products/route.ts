import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/schemas";
import { initialProducts } from "@/app/lib/initial-products";

export const runtime = "nodejs";

async function adminSession() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { session: null, response: NextResponse.json({ error: "Sign-in is required." }, { status: 401 }) };
  const role = session.user.role;
  if (!(role === "admin" || (Array.isArray(role) && role.includes("admin")))) {
    return { session: null, response: NextResponse.json({ error: "Administrator access is required." }, { status: 403 }) };
  }
  return { session, response: null };
}

export async function GET() {
  const products = await prisma.$transaction(async (transaction) => {
    const state = await transaction.catalogState.upsert({ where: { id: "main" }, create: { id: "main" }, update: {} });
    const current = await transaction.product.findMany({ orderBy: { createdAt: "asc" } });
    if (state.seededAt) return current;
    if (current.length) {
      await transaction.catalogState.update({ where: { id: "main" }, data: { seededAt: new Date() } });
      return current;
    }
    await transaction.product.createMany({ data: initialProducts, skipDuplicates: true });
    await transaction.catalogState.update({ where: { id: "main" }, data: { seededAt: new Date() } });
    return transaction.product.findMany({ orderBy: { createdAt: "asc" } });
  });
  return NextResponse.json(products, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const access = await adminSession();
  if (access.response) return access.response;
  const result = productSchema.safeParse(await request.json());
  if (!result.success) return NextResponse.json({ error: "Check the perfume details and try again.", issues: result.error.flatten() }, { status: 400 });
  const product = await prisma.product.create({ data: result.data });
  await prisma.catalogState.upsert({ where: { id: "main" }, create: { id: "main", seededAt: new Date() }, update: { seededAt: new Date() } });
  return NextResponse.json(product, { status: 201 });
}
