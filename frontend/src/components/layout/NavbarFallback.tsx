import Link from "next/link";
import { Logo } from "./Logo";
import { NAV_LINKS } from "@/lib/constants";

/**
 * Static navbar rendered in the prerendered shell of dynamic routes, before the
 * interactive Navbar (which reads the current pathname) streams in.
 */
export function NavbarFallback() {
  return (
    <header className="sticky top-0 z-50 border-b border-transparent bg-white/90 backdrop-blur-md">
      <nav className="container-page flex h-20 items-center justify-between gap-4" aria-label="Main">
        <Logo />
        <ul className="hidden gap-2 md:flex lg:gap-6">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex h-20 items-center px-3 text-[0.95rem] font-semibold text-navy/75">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="size-10" />
      </nav>
    </header>
  );
}
