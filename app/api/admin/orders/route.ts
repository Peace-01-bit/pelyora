import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user.role;
  const isAdmin = role === "admin" || (Array.isArray(role) && role.includes("admin"));
  if (!isAdmin) {
    return NextResponse.json({ error: "Administrator access is required." }, { status: session ? 403 : 401 });
  }

  try {
    const orders = await prisma.order.findMany({
      where: { status: "PAID" },
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
      take: 100,
      select: {
        id: true,
        reference: true,
        customerName: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        country: true,
        totalNaira: true,
        currency: true,
        paidAt: true,
        items: { select: { productName: true, productSize: true, unitPriceNaira: true, quantity: true } },
      },
    });
    return NextResponse.json(orders, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load Pelyora paid orders:", error);
    return NextResponse.json({ error: "Could not load successful orders right now." }, { status: 500 });
  }
}
