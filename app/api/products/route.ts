import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/schemas";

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
  const products = await prisma.product.findMany({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(products, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const access = await adminSession();
  if (access.response) return access.response;
  const result = productSchema.safeParse(await request.json());
  if (!result.success) return NextResponse.json({ error: "Check the perfume details and try again.", issues: result.error.flatten() }, { status: 400 });
  const product = await prisma.product.create({ data: result.data });
  return NextResponse.json(product, { status: 201 });
}

