"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function SetupOwnerForm() {
  const [error, setError] = useState(""); const [pending, setPending] = useState(false); const router = useRouter();
  async function submit(formData: FormData) {
    setPending(true); setError("");
    const response = await fetch("/api/setup-owner", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(formData.entries())) });
    const body = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) { setError(body.error ?? "راه‌اندازی انجام نشد."); return; }
    router.push("/"); router.refresh();
  }
  return <form action={submit} className="mt-7 space-y-4">
    <div><Label htmlFor="token">رمز راه‌اندازی</Label><Input id="token" name="token" type="password" autoComplete="off" required dir="ltr" /></div>
    <div><Label htmlFor="name">نام نمایشی</Label><Input id="name" name="name" required maxLength={80} /></div>
    <div><Label htmlFor="email">ایمیل مدیر</Label><Input id="email" name="email" type="email" autoComplete="username" required dir="ltr" /></div>
    <div><Label htmlFor="password">رمز عبور (حداقل ۱۲ نویسه)</Label><Input id="password" name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required dir="ltr" /></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    <Button className="w-full" disabled={pending}>{pending ? "در حال ساخت…" : "ساخت حساب مدیر"}</Button>
  </form>;
}
