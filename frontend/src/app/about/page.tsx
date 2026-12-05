import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, CarFront, CircleUserRound, Fuel, HeartHandshake, Route, ShieldCheck, Wallet } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "About us",
  description: "Learn about CarRental, our premium fleet, our rental conditions and frequently asked questions.",
};

const STATS = [
  { value: "13+", label: "Premium vehicles" },
  { value: "5", label: "Pickup locations" },
  { value: "4.8/5", label: "Average rating" },
  { value: "24/7", label: "Customer support" },
];

const VALUES = [
  { icon: Award, title: "Quality first", text: "Recent, carefully maintained vehicles, cleaned and inspected before every rental." },
  { icon: HeartHandshake, title: "Human service", text: "A real person reviews each request and calls you to confirm the details." },
  { icon: ShieldCheck, title: "Peace of mind", text: "Insurance and roadside assistance included with every rental." },
];

const CONDITIONS = [
  { icon: CircleUserRound, title: "Driver requirements", text: "Minimum age between 21 and 25 depending on the vehicle, and a driving licence held for at least 2 years. A valid ID or passport is required at pickup." },
  { icon: Wallet, title: "Deposit & payment", text: "No payment is taken online. The rental is paid at pickup, and a refundable security deposit is pre-authorised on a credit card." },
  { icon: Route, title: "Mileage", text: "Most vehicles include unlimited mileage. Where a daily limit applies, it is shown on the vehicle page." },
  { icon: Fuel, title: "Fuel policy", text: "Full to full: you receive the car with a full tank and return it full. Electric vehicles must be returned with at least 20% charge." },
  { icon: CarFront, title: "Rental duration", text: "From 1 to 60 days. Each started 24-hour period counts as one rental day." },
  { icon: ShieldCheck, title: "Insurance", text: "Third-party liability insurance and 24/7 roadside assistance are included in every rental." },
];

const FAQ = [
  { q: "Do I need to create an account to book?", a: "No. You simply choose a car, fill in the booking form and submit your request. You receive a booking reference to retrieve your confirmation later." },
  { q: "When is my booking confirmed?", a: "Every request starts with the status PENDING. Our team checks availability and contacts you by phone or email to confirm it, usually within a few hours." },
  { q: "Do I pay online?", a: "No online payment is required. You pay at pickup. The total shown when you book is an estimate based on the daily rate and rental duration." },
  { q: "How do I find my booking again?", a: "Use the “My Booking” button at the top of the page and enter your reference (for example CR-7K2M9QXA)." },
  { q: "Can I return the car to a different location?", a: "Yes. Uncheck “Return the car to the same location” in the booking form and choose another branch." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About CarRental"
        subtitle="Premium cars, honest prices and a booking experience without friction."
        crumbs={[{ href: "/", label: "Home" }, { label: "About" }]}
      />

      <section className="py-16">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold tracking-[0.18em] text-brand uppercase">Our story</p>
            <h2 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">Driven by simplicity</h2>
            <p className="mt-4 leading-relaxed text-navy/75">
              CarRental was founded with one idea: renting a great car should be as easy as choosing it. No endless forms,
              no mandatory accounts, no hidden fees — just a premium fleet and a team that takes care of you.
            </p>
            <p className="mt-4 leading-relaxed text-navy/75">
              From compact city cars to luxury SUVs and 7-seat vans, every vehicle in our fleet is recent, well maintained
              and ready for the road.
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {STATS.map((s) => (
                <div key={s.label} className="rounded-2xl bg-surface p-4 text-center">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-heading text-2xl font-extrabold text-brand">{s.value}</dd>
                  <dd className="mt-1 text-xs text-ink-muted">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-[32px] shadow-card-hover">
            <Image src="/cars/range-rover-evoque-3.jpg" alt="Range Rover Evoque from our fleet" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-surface py-16">
        <div className="container-page grid gap-6 md:grid-cols-3">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-border bg-white p-7 shadow-card">
              <span className="mb-4 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand">
                <Icon className="size-6" />
              </span>
              <h3 className="font-heading text-lg font-bold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="rental-conditions" className="scroll-mt-24 py-16">
        <div className="container-page">
          <h2 className="font-heading text-3xl font-extrabold text-navy">Rental conditions</h2>
          <p className="mt-2 text-ink-muted">Vehicle-specific conditions (age, deposit, mileage) are shown on each car page.</p>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CONDITIONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4 rounded-2xl border border-border p-6">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-heading font-bold text-navy">{title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-ink-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 bg-surface py-16">
        <div className="container-page max-w-3xl">
          <h2 className="text-center font-heading text-3xl font-extrabold text-navy">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-border bg-white p-5 shadow-card open:shadow-card-hover">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy">
                  {f.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-50 text-brand transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/cars" className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-3 font-semibold text-white shadow-brand hover:bg-brand-600">
              Browse our cars
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
