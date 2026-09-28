import { Suspense } from "react";
import { CheckoutConfirmation } from "@/components/checkout/checkout-confirmation";

export const metadata = { title: "Order confirmation | Pelyora" };
export default function ConfirmationPage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center text-[#75685d]">Checking your order…</main>}><CheckoutConfirmation /></Suspense>;
}
