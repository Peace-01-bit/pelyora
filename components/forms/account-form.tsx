"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { accountSchema, signInSchema, type AccountInput, type SignInInput } from "@/lib/schemas";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function AccountForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "sign-in">("register");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const registration = useForm<AccountInput>({ resolver: zodResolver(accountSchema), defaultValues: { name: "", phone: "", email: "", country: "", password: "" } });
  const signIn = useForm<SignInInput>({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });

  async function register(values: AccountInput) {
    setNotice("");
    const { error } = await authClient.signUp.email({ name: values.name, email: values.email, password: values.password, phone: values.phone, country: values.country });
    if (error) { setFailed(true); setNotice(error.message ?? "Could not create your account."); return; }
    setFailed(false); registration.reset(); router.replace("/");
  }
  async function login(values: SignInInput) {
    setNotice("");
    const { error } = await authClient.signIn.email(values);
    if (error) { setFailed(true); setNotice(error.message ?? "Could not sign in."); return; }
    setFailed(false); setNotice("You are signed in."); signIn.reset();
  }
  const errorClass = "mt-1 text-xs text-red-700";

  return <main className="mx-auto flex min-h-screen w-full max-w-xl items-center px-5 py-12">
    <Card className="w-full">
      <CardHeader className="border-b border-[#eee4d9]">
        <a href="/" className="mb-4 flex items-center gap-3 text-xs tracking-[.22em] text-[#795c3c]"><span className="grid size-9 place-items-center border border-[#bd9560] font-serif text-xl italic">P</span> PELYORA</a>
        <p className="text-[10px] font-semibold tracking-[.2em] text-[#98764f]">A MORE PERSONAL EXPERIENCE</p>
        <CardTitle className="pt-1 text-3xl">{mode === "register" ? "Make it yours." : "Welcome back."}</CardTitle>
        <CardDescription>{mode === "register" ? "Create an account for a more thoughtful way to shop." : "Sign in to your Pelyora account."}</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {mode === "register" ? <form className="grid gap-4" onSubmit={registration.handleSubmit(register)}>
          <div><Label htmlFor="reg-name">Full name</Label><Input id="reg-name" autoComplete="name" {...registration.register("name")} />{registration.formState.errors.name && <p className={errorClass}>{registration.formState.errors.name.message}</p>}</div>
          <div><Label htmlFor="reg-phone">Phone number</Label><Input id="reg-phone" type="tel" autoComplete="tel" {...registration.register("phone")} />{registration.formState.errors.phone && <p className={errorClass}>{registration.formState.errors.phone.message}</p>}</div>
          <div><Label htmlFor="reg-email">Email address</Label><Input id="reg-email" type="email" autoComplete="email" {...registration.register("email")} />{registration.formState.errors.email && <p className={errorClass}>{registration.formState.errors.email.message}</p>}</div>
          <div><Label htmlFor="reg-country">Country</Label><Select id="reg-country" {...registration.register("country")}><option value="">Choose your country</option><option>Nigeria</option><option>Ghana</option><option>Kenya</option><option>South Africa</option><option>United Kingdom</option><option>United States</option><option>Other</option></Select>{registration.formState.errors.country && <p className={errorClass}>{registration.formState.errors.country.message}</p>}</div>
          <div><Label htmlFor="reg-password">Password</Label><Input id="reg-password" type="password" autoComplete="new-password" {...registration.register("password")} />{registration.formState.errors.password && <p className={errorClass}>{registration.formState.errors.password.message}</p>}</div>
          <Button type="submit" disabled={registration.formState.isSubmitting}>{registration.formState.isSubmitting ? "Creating account…" : "Create my account"}</Button>
        </form> : <form className="grid gap-4" onSubmit={signIn.handleSubmit(login)}>
          <div><Label htmlFor="login-email">Email address</Label><Input id="login-email" type="email" autoComplete="email" {...signIn.register("email")} />{signIn.formState.errors.email && <p className={errorClass}>{signIn.formState.errors.email.message}</p>}</div>
          <div><Label htmlFor="login-password">Password</Label><Input id="login-password" type="password" autoComplete="current-password" {...signIn.register("password")} />{signIn.formState.errors.password && <p className={errorClass}>{signIn.formState.errors.password.message}</p>}</div>
          <Button type="submit" disabled={signIn.formState.isSubmitting}>{signIn.formState.isSubmitting ? "Signing in…" : "Sign in"}</Button>
        </form>}
        {notice && <p role="status" className={`mt-4 text-sm ${failed ? "text-red-700" : "text-green-800"}`}>{notice}</p>}
        <p className="mt-6 text-center text-sm text-[#75685d]">{mode === "register" ? "Already have an account?" : "New to Pelyora?"} <button className="font-medium text-[#795c3c] underline underline-offset-4" onClick={() => { setMode(mode === "register" ? "sign-in" : "register"); setNotice(""); }}> {mode === "register" ? "Sign in" : "Create an account"}</button></p>
      </CardContent>
    </Card>
  </main>;
}
