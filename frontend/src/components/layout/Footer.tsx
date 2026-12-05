import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./Logo";
import { SITE } from "@/lib/constants";

const EXPLORE = [
  { href: "/", label: "Home" },
  { href: "/cars", label: "Our Cars" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

const SUPPORT = [
  { href: "/booking/find", label: "Find My Booking" },
  { href: "/about#rental-conditions", label: "Rental Conditions" },
  { href: "/about#faq", label: "FAQ" },
  { href: "/cars?availability=AVAILABLE", label: "Available Now" },
];

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-navy text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-32 size-56 rounded-full bg-brand/85"
      />
      <div className="container-page relative grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="space-y-4">
          <Logo inverted />
          <p className="max-w-xs text-sm leading-relaxed text-white/70">
            Premium car rental made simple. Choose your car, send your request in minutes and drive away — no account
            required.
          </p>
        </div>

        <FooterColumn title="Explore" links={EXPLORE} />
        <FooterColumn title="Support" links={SUPPORT} />

        <div>
          <h3 className="mb-4 font-heading text-sm font-bold tracking-wider text-white uppercase">Contact</h3>
          <ul className="space-y-3 text-sm text-white/75">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand" />
              {SITE.address}
            </li>
            <li>
              <a href={SITE.phoneHref} className="flex gap-3 hover:text-white">
                <Phone className="mt-0.5 size-4 shrink-0 text-brand" />
                {SITE.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="flex gap-3 break-all hover:text-white">
                <Mail className="mt-0.5 size-4 shrink-0 text-brand" />
                {SITE.email}
              </a>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-brand" />
              {SITE.hours}
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/55 sm:flex-row">
          <p>© {SITE.name}. All rights reserved.</p>
          <p>Vehicle photos: Wikimedia Commons contributors (CC BY / CC BY-SA / CC0).</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h3 className="mb-4 font-heading text-sm font-bold tracking-wider text-white uppercase">{title}</h3>
      <ul className="space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-white/75 transition-colors hover:text-brand">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
