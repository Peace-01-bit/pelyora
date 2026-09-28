import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkoutSchema } from "@/lib/schemas";
import { z } from "zod";

export const runtime = "nodejs";

const initializedSchema = z.object({ status: z.boolean(), message: z.string().optional(), data: z.object({ authorization_url: z.url(), reference: z.string() }).passthrough() }).passthrough();

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Online payment is not configured yet. Please contact Pelyora." }, { status: 503 });
  const body: unknown = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please check your delivery details and bag.", issues: parsed.error.flatten() }, { status: 400 });

  const { customer, items } = parsed.data;
  const products = await prisma.product.findMany({ where: { id: { in: items.map((item) => item.productId) } } });
  if (products.length !== items.length) return NextResponse.json({ error: "One or more perfumes are no longer available. Refresh your bag and try again." }, { status: 409 });
  const productMap = new Map(products.map((product) => [product.id, product]));
  const totalNaira = items.reduce((total, item) => total + (productMap.get(item.productId)?.price ?? 0) * item.quantity, 0);
  if (!Number.isSafeInteger(totalNaira) || totalNaira < 1 || totalNaira > 10_000_000) return NextResponse.json({ error: "The order total is outside the supported range." }, { status: 400 });

  const session = await auth.api.getSession({ headers: await headers() });
  const email = customer.email.trim().toLowerCase();
  const reference = `PEL-${randomUUID().replaceAll("-", "").toUpperCase()}`;
  const order = await prisma.order.create({
    data: {
      reference,
      status: "PENDING",
      customerName: customer.name,
      email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      country: customer.country,
      currency: "NGN",
      totalNaira,
      amountKobo: BigInt(totalNaira) * BigInt(100),
      userId: session?.user.email.toLowerCase() === email ? session.user.id : undefined,
      items: { create: items.map((item) => {
        const product = productMap.get(item.productId)!;
        return { productId: product.id, productName: product.name, productSize: product.size, unitPriceNaira: product.price, quantity: item.quantity };
      }) },
    },
  });

  const baseUrl = process.env.APP_URL ?? process.env.BETTER_AUTH_URL ?? new URL(request.url).origin;
  try {
    const response = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        amount: Number(order.amountKobo),
        currency: "NGN",
        reference,
        callback_url: new URL("/checkout/confirm", baseUrl).toString(),
        metadata: { order_id: order.id, customer_name: customer.name, phone: customer.phone },
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const paystackBody: unknown = await response.json();
    const initialized = initializedSchema.safeParse(paystackBody);
    if (!response.ok || !initialized.success || !initialized.data.status || initialized.data.data.reference !== reference) {
      await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
      return NextResponse.json({ error: initialized.success ? initialized.data.message ?? "Paystack could not start checkout. Please try again." : "Paystack returned an invalid checkout response." }, { status: 502 });
    }
    return NextResponse.json({ authorizationUrl: initialized.data.data.authorization_url, reference });
  } catch (error) {
    await prisma.order.update({ where: { id: order.id }, data: { status: "FAILED" } });
    console.error("Paystack checkout initialization failed:", error);
    return NextResponse.json({ error: "We could not connect to Paystack. Please try again." }, { status: 502 });
  }
}

