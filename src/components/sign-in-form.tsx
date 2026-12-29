"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(formData: FormData) {
    setPending(true); setError("");
    const result = await authClient.signIn.email({ email: String(formData.get("email")), password: String(formData.get("password")), callbackURL: "/" });
    setPending(false);
    if (result.error) setError("ایمیل یا رمز عبور درست نیست.");
    else { router.push("/"); router.refresh(); }
  }
  return <form action={submit} className="mt-7 space-y-5">
    <div><Label htmlFor="email">ایمیل</Label><div className="relative"><Mail className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="email" name="email" type="email" autoComplete="username" required className="pr-10" placeholder="name@example.com" dir="ltr" /></div></div>
    <div><Label htmlFor="password">رمز عبور</Label><div className="relative"><KeyRound className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" /><Input id="password" name="password" type="password" autoComplete="current-password" required minLength={12} className="pr-10" placeholder="حداقل ۱۲ نویسه" dir="ltr" /></div></div>
    {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    <Button className="w-full" disabled={pending}>{pending ? "در حال ورود…" : "ورود امن"}</Button>
  </form>;
}
