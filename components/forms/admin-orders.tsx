"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type PaidOrder = {
  id: string;
  reference: string;
  customerName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  totalNaira: number;
  currency: string;
  paidAt: string | null;
  items: { productName: string; productSize: number; unitPriceNaira: number; quantity: number }[];
};

const money = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
const dateTime = (value: string | null) => value
  ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
  : "Payment confirmed";

export function AdminOrders() {
  const [orders, setOrders] = useState<PaidOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/orders", { cache: "no-store" });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(typeof result === "object" && result !== null && "error" in result && typeof result.error === "string" ? result.error : "Could not load successful orders.");
      if (!Array.isArray(result)) throw new Error("The orders response was not valid.");
      setOrders(result as PaidOrder[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load successful orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
    const refreshVisible = () => { if (document.visibilityState === "visible") void loadOrders(); };
    const interval = window.setInterval(refreshVisible, 15_000);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => { window.clearInterval(interval); document.removeEventListener("visibilitychange", refreshVisible); };
  }, [loadOrders]);

  return <Card className="mb-8">
    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><CardTitle>Successful orders</CardTitle><CardDescription>{loading ? "Checking verified payments…" : `${orders.length} paid order${orders.length === 1 ? "" : "s"} shown, newest first`}</CardDescription></div>
      <Button type="button" variant="outline" size="sm" onClick={() => void loadOrders()} disabled={loading} className="w-full sm:w-auto"><RefreshCw className="size-4" /> Refresh orders</Button>
    </CardHeader>
    <CardContent>
      {loading && orders.length === 0 ? <p className="py-5 text-sm text-[#75685d]">Loading successful orders…</p>
        : error ? <div className="flex flex-col items-start gap-3 py-4 sm:flex-row sm:items-center"><p role="alert" className="text-sm text-red-700">{error}</p><Button type="button" variant="outline" size="sm" onClick={() => void loadOrders()}>Try again</Button></div>
          : orders.length === 0 ? <p className="py-5 text-sm text-[#75685d]">No successful payments yet.</p>
            : <div className="divide-y divide-[#eee4d9]">{orders.map((order) => <article key={order.id} className="grid min-w-0 gap-4 py-5 lg:grid-cols-[minmax(0,1fr)_minmax(220px,.8fr)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2"><h3 className="break-all font-mono text-xs font-semibold text-[#795c3c]">{order.reference}</h3><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-emerald-800">PAID</span></div>
                <p className="mt-2 font-medium text-[#35271d]">{order.customerName}</p>
                <p className="mt-1 break-words text-xs leading-5 text-[#75685d]">{order.email} · {order.phone}</p>
                <p className="break-words text-xs leading-5 text-[#75685d]">{order.address}, {order.city}, {order.country}</p>
                <p className="mt-2 text-xs text-[#75685d]">Paid {dateTime(order.paidAt)}</p>
              </div>
              <div className="min-w-0 rounded-md bg-[#faf7f2] p-3 sm:p-4">
                <ul className="space-y-2">{order.items.map((item, index) => <li key={`${order.id}-${index}`} className="flex min-w-0 justify-between gap-3 text-xs"><span className="min-w-0 break-words">{item.productName} · {item.productSize} ml × {item.quantity}</span><span className="shrink-0 whitespace-nowrap">{money(item.unitPriceNaira * item.quantity)}</span></li>)}</ul>
                <div className="mt-3 flex justify-between gap-3 border-t border-[#e7ddd1] pt-3 text-sm"><span>Total paid</span><strong className="whitespace-nowrap">{money(order.totalNaira)}</strong></div>
              </div>
            </article>)}</div>}
    </CardContent>
  </Card>;
}
