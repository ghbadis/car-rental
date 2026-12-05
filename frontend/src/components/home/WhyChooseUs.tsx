"use client";

import { motion } from "framer-motion";
import { BadgeDollarSign, CalendarClock, CarFront, Headset, MapPinned, ShieldCheck } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const REASONS = [
  {
    icon: CarFront,
    title: "Premium, recent fleet",
    text: "Well-maintained vehicles from BMW, Mercedes-Benz, Audi, Land Rover, Tesla and more — most under three years old.",
  },
  {
    icon: CalendarClock,
    title: "Book in 2 minutes",
    text: "No account, no password. Pick your car, choose your dates and send your request — we confirm it quickly.",
  },
  {
    icon: BadgeDollarSign,
    title: "Transparent pricing",
    text: "One clear daily rate with the total calculated upfront. No hidden fees and no payment required to request.",
  },
  {
    icon: ShieldCheck,
    title: "Fully insured",
    text: "Every rental includes third-party liability insurance and roadside assistance for complete peace of mind.",
  },
  {
    icon: MapPinned,
    title: "Flexible pickup",
    text: "Collect and return your car at the airport, downtown, the train station or our business district office.",
  },
  {
    icon: Headset,
    title: "24/7 support",
    text: "Our team is available around the clock by phone and email, before and during your rental.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="py-20">
      <div className="container-page">
        <SectionHeading
          align="center"
          eyebrow="Why choose us"
          title="Car rental the way it should be"
          subtitle="We combine premium vehicles with a simple, human booking experience."
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.45, delay: i * 0.06 }}
              className="group rounded-2xl border border-border bg-white p-7 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-card-hover"
            >
              <span className="mb-5 grid size-12 place-items-center rounded-xl bg-brand-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                <Icon className="size-6" />
              </span>
              <h3 className="font-heading text-lg font-bold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
