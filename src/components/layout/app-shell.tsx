import Link from "next/link";
import { ArrowUpRight, BarChart3, LayoutDashboard, Plus, Settings2, WalletCards } from "lucide-react";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { HesabiBrand } from "@/components/layout/hesabi-brand";
import { InfoTip } from "@/components/ui/info-tip";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";

const nav = [
  { href: "/", label: "نمای کلی", icon: LayoutDashboard },
  { href: "/transactions", label: "تراکنش‌ها", icon: WalletCards },
  { href: "/reports", label: "گزارش‌ها", icon: BarChart3 },
];
export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const [company] = await getDb().select({ displayName: schema.companies.displayName }).from(schema.companies).limit(1);
  const studioName = company?.displayName ?? "YouX Studio";
  const environmentLabel = env.APP_ENV === "demo" ? "محیط دمو" : env.APP_ENV === "development" ? "محیط توسعه" : env.APP_ENV === "production" ? "محیط عملیاتی" : env.APP_ENV === "preview" ? "پیش‌نمایش" : "ساخت برنامه";
  const environmentTone = env.APP_ENV === "demo" ? "bg-amber-50 text-amber-800" : env.APP_ENV === "production" ? "bg-rose-50 text-rose-800" : "bg-blue-50 text-blue-800";
  return <div className="min-h-screen bg-background" dir="rtl">
    <aside className="fixed inset-y-0 right-0 z-20 hidden w-[252px] border-l border-border bg-white px-4 py-5 lg:flex lg:flex-col">
      <div className="px-2 py-2"><HesabiBrand compact studioName={studioName} /></div>
      <div className="mt-8 px-2 text-[11px] font-bold text-muted-foreground">فضای کاری</div>
      <nav className="mt-2 flex flex-col gap-1">
        {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="group flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"><Icon className="h-[18px] w-[18px]" strokeWidth={1.8} /><span>{label}</span></Link>)}
      </nav>
      <div className="mt-8 px-2 text-[11px] font-bold text-muted-foreground">مدیریت</div>
      <nav className="mt-2 flex flex-col gap-1"><Link href="/settings" className="flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"><Settings2 className="h-[18px] w-[18px]" strokeWidth={1.8} />تنظیمات شرکت</Link></nav>
      <div className="mt-auto flex items-center gap-1 px-2 py-2 text-xs text-muted-foreground"><InfoTip label="راهنمای شروع">تراکنش ابتدا پیش‌نویس می‌شود. بعد از مرور اطلاعات، خودت آن را تأیید می‌کنی؛ داده نمونه هم از تنظیمات یا گزارش‌ها آماده می‌شود.</InfoTip><span>راهنما</span><Link href="/transactions/new" className="mr-auto inline-flex items-center gap-1 font-semibold text-primary">ثبت تراکنش <ArrowUpRight className="h-3.5 w-3.5" /></Link></div>
    </aside>
    <div className="lg:pr-[252px]">
      <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-border/80 bg-white/90 px-5 backdrop-blur md:px-8">
        <HesabiBrand compact studioName={studioName} />
        <div className="flex items-center gap-2"><span className={`hidden rounded-full px-2.5 py-1 text-[10px] font-bold sm:inline-flex ${environmentTone}`}>{environmentLabel}</span><Link href="/transactions/new"><Button size="sm"><Plus className="h-4 w-4" />تراکنش جدید</Button></Link><div className="mr-2 hidden h-9 w-9 place-items-center rounded-full bg-[#e7eef7] text-xs font-bold text-primary sm:grid">{session.user.name?.slice(0,1) ?? "م"}</div><SignOutButton /></div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-7 pb-24 md:px-8 md:py-9 md:pb-28 lg:pb-9">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-border bg-white/95 px-3 py-2 backdrop-blur lg:hidden">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className="flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-semibold text-muted-foreground"><Icon className="h-[18px] w-[18px]" />{label}</Link>)}</nav>
    </div>
  </div>;
}
