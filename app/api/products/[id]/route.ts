import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/schemas";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Sign-in is required." }, { status: 401 });
  const role = session.user.role;
  if (!(role === "admin" || (Array.isArray(role) && role.includes("admin")))) return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  return null;
}

export async function PATCH(request: Request, context: Context) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await context.params;
  const result = productSchema.safeParse(await request.json());
  if (!result.success) return NextResponse.json({ error: "Check the perfume details and try again.", issues: result.error.flatten() }, { status: 400 });
  const exists = await prisma.product.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "That perfume no longer exists." }, { status: 404 });
  const product = await prisma.product.update({ where: { id }, data: result.data });
  return NextResponse.json(product);
}

export async function DELETE(_request: Request, context: Context) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { id } = await context.params;
  const exists = await prisma.product.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!exists) return NextResponse.json({ error: "That perfume no longer exists." }, { status: 404 });
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ id: exists.id });
}
