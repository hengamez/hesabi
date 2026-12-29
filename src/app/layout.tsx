import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "حسابی | مدیریت مالی YouX Studio", description: "مدیریت ساده و روشن امور مالی YouX Studio" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fa" dir="rtl"><body>{children}</body></html>; }
