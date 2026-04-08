"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CreditCard,
  ReceiptText,
  CalendarDays,
  Settings,
  LogOut,
  Menu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: Users },
  { href: "/classes", label: "Classes", icon: GraduationCap },
  { href: "/bills", label: "Bills", icon: ReceiptText },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
];

export function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [activeSessionLabel, setActiveSessionLabel] = useState<string | null>(
    null,
  );
  const [activeTermName, setActiveTermName] = useState<string | null>(null);

  useEffect(() => {
    async function loadActiveContext() {
      const cookies = document.cookie.split(";").map((c) => c.trim());
      const sessionCookie = cookies.find((c) =>
        c.startsWith("ramas_active_session_id="),
      );
      const termCookie = cookies.find((c) =>
        c.startsWith("ramas_active_term_id="),
      );

      const sessionId = sessionCookie?.split("=")[1] || null;
      const termId = termCookie?.split("=")[1] || null;

      if (!sessionId || !termId) return;

      const supabase = createClient();

      const [{ data: session }, { data: term }] = await Promise.all([
        supabase
          .from("academic_sessions")
          .select("label")
          .eq("id", sessionId)
          .single(),
        supabase.from("terms").select("name").eq("id", termId).single(),
      ]);

      if (session?.label) {
        setActiveSessionLabel(session.label);
      }
      if (term?.name) {
        setActiveTermName(term.name);
      }
    }

    loadActiveContext();
  }, []);

  const NavLinks = ({ mobile = false }: { mobile?: boolean }) => (
    <nav
      className={cn(
        "flex gap-1",
        mobile ? "flex-col" : "flex-wrap items-center gap-2",
      )}
    >
      {navItems.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => mobile && setOpen(false)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px]",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border">
      <div className="max-w-7xl mx-auto px-4 py-3 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center border border-solid">
              <img src="/ramas.jpeg" alt="" className="rounded-md" />
            </div>
            <span className="font-semibold text-base md:text-lg text-foreground truncate">
              The Ramas Admin Panel
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {activeSessionLabel && activeTermName && (
              <button
                type="button"
                onClick={() => router.push("/select-session")}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-dashed text-xs text-muted-foreground hover:border-primary/60 hover:bg-secondary/60 transition-colors max-w-[220px]"
              >
                <span className="truncate">
                  {activeSessionLabel} • {activeTermName}
                </span>
                <Badge variant="outline" className="hidden sm:inline-flex text-[10px] px-1.5 py-0">
                  Change
                </Badge>
              </button>
            )}

            <div className="hidden md:flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-9 w-9" asChild>
                <Link href="/settings">
                  <Settings className="h-4 w-4" />
                  <span className="sr-only">Settings</span>
                </Link>
              </Button>
              <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" asChild>
                <Link href="/logout">
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only">Logout</span>
                </Link>
              </Button>
            </div>

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="h-10 w-10">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <div className="flex flex-col gap-6 mt-6">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                      <GraduationCap className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <span className="font-semibold text-lg">School Manager</span>
                  </div>
                  <NavLinks mobile />
                  <div className="pt-2 border-t flex flex-col gap-2">
                    <Link
                      href="/settings"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-secondary"
                    >
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                    <Link
                      href="/logout"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-destructive hover:bg-destructive/10"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        <div className="hidden md:block">
          <NavLinks />
        </div>
      </div>
    </header>
  );
}
