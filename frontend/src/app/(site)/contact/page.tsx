import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone, Ticket } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { LOCATIONS, SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the CarRental team by phone or email, 24/7.",
};

export default function ContactPage() {
  const cards = [
    { icon: Phone, title: "Call us", text: SITE.phone, href: SITE.phoneHref, note: "24/7 for bookings and roadside assistance" },
    { icon: Mail, title: "Email us", text: SITE.email, href: `mailto:${SITE.email}`, note: "We reply within a few hours" },
    { icon: MapPin, title: "Head office", text: SITE.address, note: "Downtown office" },
    { icon: Clock, title: "Opening hours", text: SITE.hours, note: "Pickups and returns" },
  ];

  return (
    <>
      <PageHeader
        title="Contact us"
        subtitle="Questions about a car or a booking? Our team is happy to help."
        crumbs={[{ href: "/", label: "Home" }, { label: "Contact" }]}
      />
      <section className="bg-surface py-16">
        <div className="container-page">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(({ icon: Icon, title, text, href, note }) => (
              <div key={title} className="rounded-2xl border border-border bg-white p-6 shadow-card">
                <span className="mb-4 grid size-12 place-items-center rounded-xl bg-brand text-white shadow-brand">
                  <Icon className="size-5" />
                </span>
                <h2 className="font-heading text-lg font-bold text-navy">{title}</h2>
                {href ? (
                  <a href={href} className="mt-1 block font-semibold break-words text-brand hover:underline">
                    {text}
                  </a>
                ) : (
                  <p className="mt-1 font-semibold text-navy/85">{text}</p>
                )}
                <p className="mt-1 text-sm text-ink-muted">{note}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div className="rounded-2xl border border-border bg-white p-8 shadow-card">
              <h2 className="font-heading text-xl font-bold text-navy">Our pickup locations</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {LOCATIONS.map((l) => (
                  <li key={l} className="flex items-start gap-3 rounded-xl bg-surface p-4 text-sm font-medium text-navy/85">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-brand" />
                    {l}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col justify-center rounded-2xl bg-navy p-8 text-white shadow-card">
              <Ticket className="size-8 text-brand" />
              <h2 className="mt-4 font-heading text-xl font-bold">Already have a booking?</h2>
              <p className="mt-2 text-sm text-white/75">
                Check its status and details at any time with your booking reference.
              </p>
              <Link
                href="/booking/find"
                className="mt-6 inline-flex w-fit items-center rounded-full bg-brand px-6 py-3 text-sm font-semibold shadow-brand hover:bg-brand-600"
              >
                Find my booking
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
