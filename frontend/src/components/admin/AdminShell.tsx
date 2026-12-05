"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  CalendarCheck,
  CarFront,
  ContactRound,
  CreditCard,
  ExternalLink,
  FileSignature,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldAlert,
  UsersRound,
  Wrench,
  X,
} from "lucide-react";
import { NotificationBell } from "./NotificationBell";
import { getMe } from "@/lib/api/admin";
import { clearAdminSession, updateSessionUser, useAdminSession } from "@/lib/admin/session";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/bookings", label: "Reservations", icon: CalendarCheck, adminOnly: false },
  { href: "/admin/cars", label: "Cars", icon: CarFront, adminOnly: false },
  { href: "/admin/customers", label: "Customers", icon: ContactRound, adminOnly: false },
  { href: "/admin/contracts", label: "Contracts", icon: FileSignature, adminOnly: false },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, adminOnly: false },
  { href: "/admin/incidents", label: "Incidents", icon: ShieldAlert, adminOnly: false },
  { href: "/admin/maintenance", label: "Maintenance", icon: Wrench, adminOnly: false },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, adminOnly: false },
  { href: "/admin/users", label: "Staff", icon: UsersRound, adminOnly: true },
  { href: "/admin/account", label: "My account", icon: KeyRound, adminOnly: false },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Back-office frame. Redirects to /admin/login when there is no valid session. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useAdminSession();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (session === null) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
  }, [session, pathname, router]);

  // Refresh name/role once per visit (an administrator may have changed them).
  const signedIn = !!session;
  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    getMe(controller.signal).then(updateSessionUser, () => {});
    return () => controller.abort();
  }, [signedIn]);

  if (!session) {
    return (
      <div className="flex flex-1 items-center justify-center py-32 text-ink-muted" aria-busy="true">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  const logout = () => {
    clearAdminSession();
    router.replace("/admin/login");
  };

  const nav = (
    <nav className="flex flex-col gap-0.5" aria-label="Admin">
      {NAV.filter((item) => !item.adminOnly || session.user.role === "ADMIN").map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
              active ? "bg-brand text-white shadow-brand" : "text-white/70 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-white/10 pt-4">
      <Link
        href="/"
        target="_blank"
        className="flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white"
      >
        <ExternalLink className="size-4.5" />
        View website
      </Link>
      <button
        type="button"
        onClick={logout}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white"
      >
        <LogOut className="size-4.5" />
        Sign out
      </button>
      <div className="px-4 pt-2 text-xs text-white/40">
        Signed in as
        <p className="truncate text-sm font-semibold text-white/80">{session.user.fullName}</p>
        <p>
          @{session.user.username} · {session.user.role === "ADMIN" ? "Administrator" : "Employee"}
        </p>
      </div>
    </div>
  );

  const brand = (
    <Link href="/admin" className="font-heading text-xl font-extrabold tracking-tight text-white">
      Car<span className="text-brand">Rental</span>
      <span className="ml-2 rounded-md bg-white/10 px-1.5 py-0.5 align-middle text-[0.65rem] font-bold tracking-widest text-white/70 uppercase">
        Admin
      </span>
    </Link>
  );

  return (
    <div className="flex flex-1">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 bg-navy p-5 lg:flex">
        <div className="px-2 pt-2">{brand}</div>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">{nav}</div>
        {footer}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 bg-navy lg:hidden">
          <div className="flex h-16 items-center justify-between gap-2 px-4">
            {brand}
            <span className="ml-auto">
              <NotificationBell dark />
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="grid size-10 place-items-center rounded-full text-white hover:bg-white/10"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
          {menuOpen && (
            <div className="space-y-4 border-t border-white/10 p-4">
              {nav}
              {footer}
            </div>
          )}
        </header>

        {/* Desktop top bar */}
        <div className="hidden items-center justify-end px-8 pt-5 lg:flex">
          <NotificationBell />
        </div>

        <main className="flex-1 px-4 py-8 sm:px-8 lg:pt-2">{children}</main>
      </div>
    </div>
  );
}
