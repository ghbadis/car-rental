"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CarFront, House, Info, Mail, Menu, Search, Ticket, X } from "lucide-react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home", icon: House },
  { href: "/cars", label: "Cars", icon: CarFront },
  { href: "/about", label: "About", icon: Info },
  { href: "/contact", label: "Contact", icon: Mail },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/cars?search=${encodeURIComponent(q)}` : "/cars");
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b bg-white/90 backdrop-blur-md transition-shadow",
        scrolled ? "border-border shadow-[0_6px_20px_-12px_rgb(23_32_51/0.25)]" : "border-transparent",
      )}
    >
      <nav className="container-page flex h-20 items-center justify-between gap-4" aria-label="Main">
        <Logo />

        <ul className="hidden items-stretch gap-2 md:flex lg:gap-6">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href} className="relative">
                <Link
                  href={href}
                  className={cn(
                    "flex h-20 items-center gap-2 px-3 text-[0.95rem] font-semibold transition-colors",
                    active ? "text-navy" : "text-navy/75 hover:text-navy",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className={cn("size-5", active ? "text-brand" : "text-navy/70")} strokeWidth={2.2} />
                  {label}
                </Link>
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-brand"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-full text-navy transition-colors hover:bg-brand-50 hover:text-brand"
            aria-label="Search cars"
            aria-expanded={searchOpen}
          >
            <Search className="size-5" strokeWidth={2.2} />
          </button>
          <span className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
          <Link
            href="/booking/find"
            className="hidden items-center gap-2 rounded-full border-2 border-brand px-4 py-2 text-sm font-semibold text-brand transition-all hover:bg-brand hover:text-white hover:shadow-brand sm:inline-flex"
          >
            <Ticket className="size-4.5" />
            My Booking
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-navy hover:bg-brand-50 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border bg-white"
          >
            <form onSubmit={submitSearch} className="container-page flex items-center gap-3 py-4" role="search">
              <Search className="size-5 text-brand" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by brand or model, e.g. BMW, Golf, Evoque…"
                className="h-11 flex-1 bg-transparent text-base text-navy outline-none placeholder:text-ink-muted"
                aria-label="Search by brand or model"
                maxLength={80}
              />
              <button
                type="submit"
                className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-brand transition hover:bg-brand-600"
              >
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border bg-white md:hidden"
          >
            <ul className="container-page flex flex-col gap-1 py-4">
              {LINKS.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-4 py-3 font-semibold",
                      isActive(pathname, href) ? "bg-brand-50 text-brand" : "text-navy hover:bg-surface",
                    )}
                  >
                    <Icon className="size-5" />
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/booking/find"
                  onClick={() => setMobileOpen(false)}
                  className="mt-2 flex items-center justify-center gap-2 rounded-full border-2 border-brand px-4 py-3 font-semibold text-brand"
                >
                  <Ticket className="size-5" />
                  My Booking
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
