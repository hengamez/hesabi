"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
export function SignOutButton() {
 const router=useRouter();
 return <Button variant="ghost" size="icon" aria-label="خروج از حساب" title="خروج از حساب" onClick={async()=>{await authClient.signOut();router.push("/sign-in");router.refresh();}}><LogOut className="h-4 w-4" /></Button>;
}
