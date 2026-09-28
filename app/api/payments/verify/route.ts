import { NextResponse } from "next/server";
import { verifyAndFinalizeOrder } from "@/lib/payments/paystack";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const reference = new URL(request.url).searchParams.get("reference");
  if (!reference || reference.length > 100) return NextResponse.json({ error: "A valid payment reference is required." }, { status: 400 });
  try {
    const result = await verifyAndFinalizeOrder(reference);
    if (!result) return NextResponse.json({ error: "We could not find that Pelyora order." }, { status: 404 });
    const { order } = result;
    return NextResponse.json({
      status: result.status,
      receiptSent: "receiptSent" in result ? result.receiptSent : false,
      receiptConfigured: result.receiptConfigured,
      order: { reference: order.reference, name: order.customerName, email: order.email, totalNaira: order.totalNaira, currency: order.currency, items: order.items.map((item) => ({ name: item.productName, size: item.productSize, quantity: item.quantity, unitPriceNaira: item.unitPriceNaira })) },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pelyora payment verification failed:", error);
    return NextResponse.json({ error: "We could not verify this payment just yet. Please try again." }, { status: 502 });
  }
}
