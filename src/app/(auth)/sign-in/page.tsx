import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { SignInForm } from "@/components/sign-in-form";
import { HesabiBrand } from "@/components/layout/hesabi-brand";
import { env } from "@/lib/env";
export default async function SignInPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect("/");
  return <div className="min-h-screen bg-[#f6f9fc] px-5 py-12" dir="rtl">
    <div className="mx-auto max-w-[420px]">
      <div className="mb-4 flex justify-center"><HesabiBrand centered /></div><div className="mb-6 flex justify-center"><span className={`rounded-full px-3 py-1 text-[11px] font-bold ${env.APP_ENV === "demo" ? "bg-amber-50 text-amber-800" : env.APP_ENV === "production" ? "bg-rose-50 text-rose-800" : "bg-blue-50 text-blue-800"}`}>{env.APP_ENV === "demo" ? "محیط دمو" : env.APP_ENV === "production" ? "محیط عملیاتی" : env.APP_ENV === "preview" ? "پیش‌نمایش" : "محیط توسعه"}</span></div>
      <div className="rounded-[28px] border border-border bg-white p-7 shadow-soft sm:p-9">
        <h1 className="text-xl font-extrabold">ورود به حساب</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">برای مشاهده اطلاعات مالی استودیو وارد شوید.</p>
        <SignInForm />
        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">برای راه‌اندازی اولیه؟ <Link href="/setup-owner" className="font-bold text-primary">ساخت حساب مدیر</Link></div>
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">دسترسی فقط برای اعضای مجاز YouX Studio</p>
    </div>
  </div>;
}
