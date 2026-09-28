import { prisma } from "@/lib/prisma";
import { z } from "zod";

const paystackResponseSchema = z.object({
  status: z.boolean(),
  message: z.string().optional(),
  data: z.object({
    status: z.string(),
    reference: z.string(),
    amount: z.number().int(),
    currency: z.string(),
  }).passthrough(),
}).passthrough();

function paystackKey() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is missing. Add your Paystack secret key to .env.local.");
  return key;
}

export async function verifyPaystack(reference: string) {
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${paystackKey()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const body: unknown = await response.json();
  const parsed = paystackResponseSchema.safeParse(body);
  if (!response.ok || !parsed.success || !parsed.data.status) {
    throw new Error(parsed.success ? parsed.data.message ?? "Paystack verification failed." : "Paystack returned an invalid verification response.");
  }
  return parsed.data.data;
}

async function sendReceipt(orderId: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RECEIPT_FROM_EMAIL;
  if (!apiKey || !from) return false;

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status !== "PAID" || order.receiptSentAt) return Boolean(order?.receiptSentAt);
  const claim = await prisma.order.updateMany({
    where: { id: orderId, status: "PAID", receiptSentAt: null, receiptClaimedAt: null },
    data: { receiptClaimedAt: new Date() },
  });
  if (!claim.count) return false;

  const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
  const rows = order.items.map((item) => `<tr><td style="padding:10px 0;border-bottom:1px solid #e9dfd1">${escapeHtml(item.productName)} · ${item.productSize} ml × ${item.quantity}</td><td style="padding:10px 0;border-bottom:1px solid #e9dfd1;text-align:right">₦${(item.unitPriceNaira * item.quantity).toLocaleString("en-NG")}</td></tr>`).join("");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [order.email],
        subject: `Your Pelyora order ${order.reference} is confirmed`,
        html: `<div style="max-width:600px;margin:auto;padding:36px 24px;background:#fbf8f2;color:#35271d;font-family:Arial,sans-serif"><p style="letter-spacing:4px;color:#997448">PELYORA</p><h1 style="font-family:Georgia,serif;font-weight:400">Thank you, ${escapeHtml(order.customerName)}.</h1><p>Your payment is confirmed. Your fragrance is on its way to being prepared.</p><p><strong>Order reference:</strong> ${escapeHtml(order.reference)}</p><table style="width:100%;border-collapse:collapse">${rows}<tr><td style="padding-top:16px"><strong>Total paid</strong></td><td style="padding-top:16px;text-align:right"><strong>₦${order.totalNaira.toLocaleString("en-NG")}</strong></td></tr></table><p style="margin-top:30px;color:#77695c">Delivery to: ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.country)}<br/>We'll be in touch with your delivery updates.</p></div>`,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error(`Receipt provider returned ${response.status}`);
    await prisma.order.update({ where: { id: orderId }, data: { receiptSentAt: new Date(), receiptClaimedAt: null } });
    return true;
  } catch (error) {
    console.error("Pelyora receipt email could not be sent:", error);
    await prisma.order.updateMany({ where: { id: orderId, receiptSentAt: null }, data: { receiptClaimedAt: null } });
    return false;
  }
}

export async function verifyAndFinalizeOrder(reference: string) {
  const order = await prisma.order.findUnique({ where: { reference }, include: { items: true } });
  if (!order) return null;
  const transaction = await verifyPaystack(reference);
  if (transaction.reference !== order.reference) throw new Error("The payment reference does not match this order.");

  if (transaction.status === "success") {
    if (transaction.amount !== Number(order.amountKobo) || transaction.currency !== order.currency) {
      return { order, status: "REVIEW" as const, receiptConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RECEIPT_FROM_EMAIL) };
    }
    if (order.status !== "PAID") {
      await prisma.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "PAID", paidAt: new Date() } });
    }
  } else if (["failed", "abandoned", "reversed"].includes(transaction.status)) {
    await prisma.order.updateMany({ where: { id: order.id, status: "PENDING" }, data: { status: "FAILED" } });
  }

  const current = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true } });
  if (!current) return null;
  const receiptSent = current.status === "PAID" ? await sendReceipt(current.id) : false;
  const refreshed = await prisma.order.findUnique({ where: { id: current.id }, include: { items: true } });
  if (!refreshed) return null;
  return {
    order: refreshed,
    status: refreshed.status as "PENDING" | "PAID" | "FAILED",
    receiptSent,
    receiptConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RECEIPT_FROM_EMAIL),
  };
}
