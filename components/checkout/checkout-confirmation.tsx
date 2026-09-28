"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;
const responseSchema = z.object({
  status: z.enum(["PAID", "PENDING", "FAILED", "REVIEW"]),
  receiptSent: z.boolean().optional(),
  receiptConfigured: z.boolean().optional(),
  error: z.string().optional(),
  order: z.object({
    reference: z.string(), name: z.string(), email: z.string(), totalNaira: z.number(), currency: z.string(),
    items: z.array(z.object({ name: z.string(), size: z.number(), quantity: z.number(), unitPriceNaira: z.number() })),
  }).optional(),
});
type Result = z.infer<typeof responseSchema>;

export function CheckoutConfirmation() {
  const searchParams = useSearchParams();
  const reference = searchParams.get("reference");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const verify = useCallback(async () => {
    if (!reference) { setError("We couldn't find a payment reference for this order."); return; }
    setChecking(true); setError("");
    try {
      const response = await fetch(`/api/payments/verify?reference=${encodeURIComponent(reference)}`, { cache: "no-store" });
      const body: unknown = await response.json();
      const parsed = responseSchema.safeParse(body);
      if (!response.ok || !parsed.success) throw new Error(parsed.success ? parsed.data.error ?? "Payment verification failed." : "Payment verification failed.");
      if (parsed.data.status === "PAID") localStorage.removeItem("pelyora-bag");
      setResult(parsed.data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't verify your payment just yet."); }
    finally { setChecking(false); }
  }, [reference]);
  useEffect(() => { void verify(); }, [verify]);

  const order = result?.order;
  const paid = result?.status === "PAID";
  return <main className="mx-auto grid min-h-screen max-w-2xl place-items-center px-5 py-12">
    <Card className="w-full"><CardHeader><p className="text-[10px] font-semibold tracking-[.22em] text-[#98764f]">PELYORA · ORDER UPDATE</p><CardTitle>{checking && !result ? "Confirming your payment…" : paid ? "Your order is confirmed." : result?.status === "PENDING" ? "Payment is still processing." : result?.status === "REVIEW" ? "We’re checking your payment." : result?.status === "FAILED" ? "Payment was not completed." : "We’re checking your order."}</CardTitle><CardDescription>{paid ? `Thank you, ${order?.name}. Your fragrance order is being prepared.` : result?.status === "PENDING" ? "Paystack has not confirmed the transaction yet. Give it a moment, then check again." : result?.status === "REVIEW" ? "The payment details need a manual review. Please contact Pelyora and include your order reference." : result?.status === "FAILED" ? "No successful payment was confirmed for this order. You can return to the shop and try again." : "We verify every transaction securely with Paystack before confirming an order."}</CardDescription></CardHeader><CardContent className="space-y-5">
      {order && <div className="rounded-lg border border-[#e7ddd1] bg-[#fbf8f2] p-4"><div className="flex flex-wrap justify-between gap-2 text-sm"><span>Order reference</span><strong className="break-all">{order.reference}</strong></div>{paid && <><ul className="my-4 space-y-2 border-y border-[#e7ddd1] py-4 text-sm">{order.items.map((item, index) => <li key={`${item.name}-${index}`} className="flex justify-between gap-3"><span>{item.name} · {item.size} ml × {item.quantity}</span><span>{money(item.unitPriceNaira * item.quantity)}</span></li>)}</ul><div className="flex justify-between text-sm"><span>Total paid</span><strong>{money(order.totalNaira)}</strong></div></>}</div>}
      {paid && <p role="status" className="text-sm text-[#75685d]">{result.receiptSent ? `A receipt was sent to ${order?.email}.` : result.receiptConfigured ? "Your order is confirmed. Your receipt email is being prepared." : "Your order is confirmed. Email receipts will send once Pelyora email settings are configured."}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex flex-wrap gap-3"><Button variant={paid ? "default" : "outline"} asChild><a href="/">{paid ? "Back to the Pelyora shop" : "Return to the shop"}</a></Button>{!paid && <Button variant="outline" onClick={() => void verify()} disabled={checking}>{checking ? "Checking…" : "Check payment again"}</Button>}</div>
    </CardContent></Card>
  </main>;
}

