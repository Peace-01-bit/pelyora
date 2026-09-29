"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { LogOut, Pencil, Plus, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { productSchema, signInSchema, type ProductInput, type SignInInput } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AdminOrders } from "@/components/forms/admin-orders";

type Product = ProductInput & { id: string };
const blankProduct = { name: "", type: "", gender: "unisex" as const, tag: "NEW ARRIVAL", size: 50, price: 0, tone: "amber" as const, description: "", top: "", heart: "", base: "", wear: "" };
const money = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

export function AdminConsole() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const login = useForm<SignInInput>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });
  const form = useForm<z.input<typeof productSchema>, unknown, ProductInput>({ resolver: zodResolver(productSchema), defaultValues: blankProduct });
  const role = session?.user.role;
  const isAdmin = role === "admin" || (Array.isArray(role) && role.includes("admin"));

  async function loadProducts() {
    setLoading(true);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load the perfume catalogue.");
      setProducts(await response.json());
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not load the perfume catalogue."); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (isAdmin) void loadProducts(); }, [isAdmin]);

  async function signIn(values: SignInInput) {
    setNotice("");
    const { error } = await authClient.signIn.email(values);
    if (error) setNotice(error.message ?? "Sign-in failed.");
  }
  function beginEdit(product: Product) {
    setEditingId(product.id);
    form.reset({ name: product.name, type: product.type, gender: product.gender, tag: product.tag, size: product.size, price: product.price, tone: product.tone, description: product.description, top: product.top, heart: product.heart, base: product.base, wear: product.wear });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function saveProduct(values: ProductInput) {
    setNotice("");
    const response = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
    const body = await response.json();
    if (!response.ok) { setNotice(body.error ?? "Could not save this perfume."); return; }
    setNotice(editingId ? "Perfume details updated for all shoppers." : "Perfume added to the shared catalogue.");
    setEditingId(null); form.reset(blankProduct); await loadProducts();
  }
  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete ${product.name} from the shared catalogue?`)) return;
    const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    const body = await response.json();
    if (!response.ok) { setNotice(body.error ?? "Could not delete this perfume."); return; }
    setNotice(`${product.name} was removed for all shoppers.`); await loadProducts();
  }

  if (sessionPending) return <main className="mx-auto grid min-h-screen max-w-6xl place-items-center p-6 text-[#75685d]">Checking your Pelyora session…</main>;
  if (!session) return <main className="mx-auto flex min-h-screen max-w-lg items-center px-5 py-12"><Card className="w-full"><CardHeader><a href="/" className="mb-3 text-xs tracking-[.22em] text-[#795c3c]">← PELYORA</a><p className="text-[10px] font-semibold tracking-[.2em] text-[#98764f]">CATALOGUE CONTROL</p><CardTitle>Administrator sign in</CardTitle><CardDescription>Sign in with an account that has the admin role.</CardDescription></CardHeader><CardContent><form className="grid gap-4" onSubmit={login.handleSubmit(signIn)}><div><Label htmlFor="admin-email">Email address</Label><Input id="admin-email" type="email" autoComplete="email" {...login.register("email")} />{login.formState.errors.email && <p className="mt-1 text-xs text-red-700">{login.formState.errors.email.message}</p>}</div><div><Label htmlFor="admin-password">Password</Label><Input id="admin-password" type="password" autoComplete="current-password" {...login.register("password")} />{login.formState.errors.password && <p className="mt-1 text-xs text-red-700">{login.formState.errors.password.message}</p>}</div><Button type="submit" disabled={login.formState.isSubmitting}>{login.formState.isSubmitting ? "Signing in…" : "Sign in"}</Button>{notice && <p role="status" className="text-sm text-red-700">{notice}</p>}</form></CardContent></Card></main>;
  if (!isAdmin) return <main className="mx-auto flex min-h-screen max-w-xl items-center px-5 py-12"><Card className="w-full"><CardHeader><CardTitle>Admin access required</CardTitle><CardDescription>This account can shop, but it does not have permission to manage the perfume catalogue.</CardDescription></CardHeader><CardContent className="flex gap-3"><Button variant="outline" onClick={() => authClient.signOut()}>Sign out</Button><Button variant="ghost" asChild><a href="/">Back to Pelyora</a></Button></CardContent></Card></main>;

  const fieldError = (name: keyof ProductInput) => form.formState.errors[name]?.message?.toString();
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-9 sm:px-8">
    <header className="mb-8 flex items-center justify-between border-b border-[#e7ddd1] pb-5"><a href="/" className="flex items-center gap-3 text-xs tracking-[.22em] text-[#795c3c]"><span className="grid size-9 place-items-center border border-[#bd9560] font-serif text-xl italic">P</span> PELYORA</a><Button variant="outline" size="sm" onClick={() => authClient.signOut()}><LogOut className="size-4" /> Sign out</Button></header>
    <div className="mb-7"><p className="text-[10px] font-semibold tracking-[.22em] text-[#98764f]">CATALOGUE CONTROL</p><h1 className="mt-2 font-serif text-4xl font-medium">Manage perfumes</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[#75685d]">Catalogue changes are saved in Neon and appear for every shopper using this app.</p></div>
    <AdminOrders />
    <Card className="mb-8"><CardHeader><CardTitle>{editingId ? "Update a perfume" : "Add a perfume"}</CardTitle><CardDescription>Maintain the same scent details, size, and price shoppers see in the store.</CardDescription></CardHeader><CardContent><form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(saveProduct)}>
      <div><Label htmlFor="p-name">Perfume name</Label><Input id="p-name" {...form.register("name")} />{fieldError("name") && <p className="mt-1 text-xs text-red-700">{fieldError("name")}</p>}</div>
      <div><Label htmlFor="p-type">Fragrance family</Label><Input id="p-type" {...form.register("type")} />{fieldError("type") && <p className="mt-1 text-xs text-red-700">{fieldError("type")}</p>}</div>
      <div><Label htmlFor="p-gender">Audience</Label><Select id="p-gender" {...form.register("gender")}><option value="women">For her</option><option value="men">For him</option><option value="unisex">Unisex</option></Select></div>
      <div><Label htmlFor="p-tag">Badge</Label><Input id="p-tag" {...form.register("tag")} />{fieldError("tag") && <p className="mt-1 text-xs text-red-700">{fieldError("tag")}</p>}</div>
      <div><Label htmlFor="p-size">Size (ml)</Label><Input id="p-size" type="number" min="1" {...form.register("size", { valueAsNumber: true })} />{fieldError("size") && <p className="mt-1 text-xs text-red-700">{fieldError("size")}</p>}</div>
      <div><Label htmlFor="p-price">Price (₦)</Label><Input id="p-price" type="number" min="1" step="1" {...form.register("price", { valueAsNumber: true })} />{fieldError("price") && <p className="mt-1 text-xs text-red-700">{fieldError("price")}</p>}</div>
      <div><Label htmlFor="p-tone">Bottle colour</Label><Select id="p-tone" {...form.register("tone")}><option value="amber">Amber</option><option value="smoke">Smoke</option><option value="rose">Rose</option><option value="plum">Plum</option><option value="cream">Cream</option></Select></div>
      <div className="md:col-span-2"><Label htmlFor="p-description">Description</Label><Textarea id="p-description" {...form.register("description")} />{fieldError("description") && <p className="mt-1 text-xs text-red-700">{fieldError("description")}</p>}</div>
      <div><Label htmlFor="p-top">Top notes</Label><Input id="p-top" {...form.register("top")} />{fieldError("top") && <p className="mt-1 text-xs text-red-700">{fieldError("top")}</p>}</div>
      <div><Label htmlFor="p-heart">Heart notes</Label><Input id="p-heart" {...form.register("heart")} />{fieldError("heart") && <p className="mt-1 text-xs text-red-700">{fieldError("heart")}</p>}</div>
      <div><Label htmlFor="p-base">Base notes</Label><Input id="p-base" {...form.register("base")} />{fieldError("base") && <p className="mt-1 text-xs text-red-700">{fieldError("base")}</p>}</div>
      <div><Label htmlFor="p-wear">Best worn</Label><Input id="p-wear" {...form.register("wear")} />{fieldError("wear") && <p className="mt-1 text-xs text-red-700">{fieldError("wear")}</p>}</div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2"><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? "Saving…" : editingId ? "Save changes" : <><Plus className="size-4" /> Add perfume</>}</Button>{editingId && <Button type="button" variant="outline" onClick={() => { setEditingId(null); form.reset(blankProduct); }}>Cancel edit</Button>}</div>
    </form>{notice && <p role="status" className="mt-4 text-sm text-[#76552f]">{notice}</p>}</CardContent></Card>
    <Card><CardHeader><CardTitle>Current collection</CardTitle><CardDescription>{loading ? "Refreshing catalogue…" : `${products.length} perfumes available to shoppers`}</CardDescription></CardHeader><CardContent><div className="divide-y divide-[#eee4d9]">{products.map((product) => <article key={product.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-serif text-lg">{product.name}</h2><p className="mt-1 text-xs text-[#75685d]">{product.type} · {product.size} ml · {money(product.price)}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => beginEdit(product)}><Pencil className="size-3.5" /> Edit</Button><Button variant="destructive" size="sm" onClick={() => void deleteProduct(product)}><Trash2 className="size-3.5" /> Delete</Button></div></article>)}{!products.length && !loading && <p className="py-8 text-sm text-[#75685d]">No perfumes in the catalogue yet.</p>}</div></CardContent></Card>
  </main>;
}

