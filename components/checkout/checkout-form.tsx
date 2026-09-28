"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { checkoutCustomerSchema, type CheckoutCustomerInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Perfume } from "@/app/lib/initial-products";

const bagSchema = z.record(z.string(), z.number().int().min(1).max(20));
const money = (value: number) => `₦${value.toLocaleString("en-NG")}`;

export function CheckoutForm() {
  const [bag, setBag] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<Perfume[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const form = useForm<CheckoutCustomerInput>({
    resolver: zodResolver(checkoutCustomerSchema),
    defaultValues: { name: "", email: "", phone: "", address: "", city: "", country: "Nigeria" },
  });
  const items = useMemo(() => Object.entries(bag).map(([id, quantity]) => ({ product: products.find((product) => product.id === id), productId: id, quantity })).filter((item): item is { product: Perfume; productId: string; quantity: number } => Boolean(item.product)), [bag, products]);
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    let active = true;
    try {
      const stored = localStorage.getItem("pelyora-bag");
      if (stored) {
        const parsed = bagSchema.safeParse(JSON.parse(stored));
        if (parsed.success && active) setBag(parsed.data);
      }
    } catch { localStorage.removeItem("pelyora-bag"); }
    void fetch("/api/products", { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error("We could not load current perfume prices."); return response.json() as Promise<Perfume[]>; })
      .then((catalogue) => { if (active) setProducts(catalogue); })
      .catch(() => { if (active) setNotice("We could not confirm current perfume prices. Your bag is still saved; please try again shortly."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function submit(customer: CheckoutCustomerInput) {
    setNotice("");
    if (!items.length) { setNotice("Your bag is empty or one of its perfumes is no longer available."); return; }
    setSubmitting(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer, items: items.map(({ productId, quantity }) => ({ productId, quantity })) }),
      });
      const result: unknown = await response.json();
      const parsed = z.object({ authorizationUrl: z.url().optional(), error: z.string().optional() }).safeParse(result);
      if (!response.ok || !parsed.success || !parsed.data.authorizationUrl) throw new Error(parsed.success ? parsed.data.error ?? "We could not start checkout." : "We could not start checkout.");
      localStorage.removeItem("pelyora-bag");
      window.location.assign(parsed.data.authorizationUrl);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "We could not start checkout. Please try again.");
      setSubmitting(false);
    }
  }

  const fieldError = (field: keyof CheckoutCustomerInput) => form.formState.errors[field]?.message;
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-9 sm:px-8">
    <header className="mb-8 flex items-center justify-between border-b border-[#e7ddd1] pb-5"><a href="/" className="flex items-center gap-3 text-xs tracking-[.22em] text-[#795c3c]"><span className="grid size-9 place-items-center border border-[#bd9560] font-serif text-xl italic">P</span> PELYORA</a><a href="/" className="text-sm text-[#795c3c]">← Continue shopping</a></header>
    <div className="mb-8"><p className="text-[10px] font-semibold tracking-[.22em] text-[#98764f]">A LITTLE LUXURY, ON ITS WAY</p><h1 className="mt-2 font-serif text-4xl font-medium">Checkout</h1><p className="mt-2 text-sm text-[#75685d]">Your details are used to prepare and deliver your order.</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-[1.2fr_.8fr]">
      <Card><CardHeader><CardTitle>Delivery details</CardTitle><CardDescription>Enter where you would like your Pelyora order delivered.</CardDescription></CardHeader><CardContent><form id="checkout-form" className="grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(submit)}>
        <div className="sm:col-span-2"><Label htmlFor="checkout-name">Full name</Label><Input id="checkout-name" autoComplete="name" {...form.register("name")} />{fieldError("name") && <p className="mt-1 text-xs text-red-700">{fieldError("name")}</p>}</div>
        <div><Label htmlFor="checkout-email">Email for your receipt</Label><Input id="checkout-email" type="email" autoComplete="email" {...form.register("email")} />{fieldError("email") && <p className="mt-1 text-xs text-red-700">{fieldError("email")}</p>}</div>
        <div><Label htmlFor="checkout-phone">Phone number</Label><Input id="checkout-phone" type="tel" autoComplete="tel" {...form.register("phone")} />{fieldError("phone") && <p className="mt-1 text-xs text-red-700">{fieldError("phone")}</p>}</div>
        <div className="sm:col-span-2"><Label htmlFor="checkout-address">Street address</Label><Textarea id="checkout-address" autoComplete="street-address" {...form.register("address")} />{fieldError("address") && <p className="mt-1 text-xs text-red-700">{fieldError("address")}</p>}</div>
        <div><Label htmlFor="checkout-city">City</Label><Input id="checkout-city" autoComplete="address-level2" {...form.register("city")} />{fieldError("city") && <p className="mt-1 text-xs text-red-700">{fieldError("city")}</p>}</div>
        <div><Label htmlFor="checkout-country">Country</Label><Input id="checkout-country" autoComplete="country-name" {...form.register("country")} />{fieldError("country") && <p className="mt-1 text-xs text-red-700">{fieldError("country")}</p>}</div>
      </form></CardContent></Card>
      <Card><CardHeader><CardTitle>Your order</CardTitle><CardDescription>Prices are confirmed from the live catalogue before payment.</CardDescription></CardHeader><CardContent>
        {loading ? <p className="text-sm text-[#75685d]">Loading your bag…</p> : notice && !products.length ? <div className="space-y-4"><p role="status" className="text-sm text-red-700">{notice}</p><Button variant="outline" asChild><a href="/#collection">Return to perfumes</a></Button></div> : !items.length ? <div className="space-y-4"><p className="text-sm text-[#75685d]">Your bag is empty.</p><Button variant="outline" asChild><a href="/#collection">Explore perfumes</a></Button></div> : <>
          <ul className="divide-y divide-[#eee4d9]">{items.map(({ product, quantity }) => <li key={product.id} className="flex justify-between gap-4 py-3 text-sm"><span><strong className="font-medium">{product.name}</strong><span className="block text-xs text-[#75685d]">{product.size} ml · Quantity {quantity}</span></span><span className="whitespace-nowrap">{money(product.price * quantity)}</span></li>)}</ul>
          <div className="mt-4 flex justify-between border-t border-[#e7ddd1] pt-4 text-sm"><span>Order total</span><strong className="text-base">{money(total)}</strong></div><p className="mt-2 text-xs leading-5 text-[#75685d]">Delivery will be arranged after checkout. Your final amount is verified securely with Paystack.</p>
          <Button form="checkout-form" type="submit" className="mt-5 w-full" disabled={submitting || loading}>{submitting ? "Connecting to Paystack…" : "Continue to secure payment"}</Button>
          <p className="mt-3 text-center text-[11px] text-[#75685d]">Secure checkout powered by Paystack</p>
        </>}
        {notice && <p role="status" className="mt-4 text-sm text-red-700">{notice}</p>}
      </CardContent></Card>
    </div>
  </main>;
}

