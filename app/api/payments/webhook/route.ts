import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndFinalizeOrder } from "@/lib/payments/paystack";

export const runtime = "nodejs";
const eventSchema = z.object({ event: z.string(), data: z.object({ reference: z.string() }).passthrough() }).passthrough();

export async function POST(request: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.json({ error: "Payment webhook is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature") ?? "";
  const expected = createHmac("sha512", secret).update(rawBody).digest("hex");
  const providedBytes = Buffer.from(signature, "hex");
  const expectedBytes = Buffer.from(expected, "hex");
  if (providedBytes.length !== expectedBytes.length || !timingSafeEqual(providedBytes, expectedBytes)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  const parsed = eventSchema.safeParse(JSON.parse(rawBody));
  if (!parsed.success) return NextResponse.json({ error: "Invalid webhook event." }, { status: 400 });
  if (parsed.data.event === "charge.success") {
    try {
      await verifyAndFinalizeOrder(parsed.data.data.reference);
    } catch (error) {
      console.error("Pelyora Paystack webhook processing failed:", error);
      return NextResponse.json({ error: "Webhook processing failed." }, { status: 502 });
    }
  }
  return NextResponse.json({ received: true });
}
