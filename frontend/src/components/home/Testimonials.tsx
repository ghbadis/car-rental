"use client";

import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const TESTIMONIALS = [
  {
    name: "Sarah M.",
    role: "Business traveller",
    car: "BMW 320i",
    text: "The whole process took two minutes. The car was spotless and waiting for me at the airport. I'll definitely book again for my next trip.",
  },
  {
    name: "Karim B.",
    role: "Family holiday",
    car: "Mercedes-Benz V-Class",
    text: "Perfect for our family of six. Plenty of space for the luggage, and the team called us right after the request to confirm everything.",
  },
  {
    name: "Elena R.",
    role: "Weekend getaway",
    car: "Range Rover Evoque",
    text: "Clear prices, no surprises at pickup and a beautiful car. Not having to create yet another account was a real plus.",
  },
];

export function Testimonials() {
  return (
    <section className="relative overflow-hidden bg-navy py-20 text-white">
      <div aria-hidden="true" className="absolute -top-32 -left-32 size-96 rounded-full bg-brand/20 blur-3xl" />
      <div className="container-page relative">
        <SectionHeading
          align="center"
          eyebrow="Testimonials"
          title="What our customers say"
          className="[&_h2]:text-white [&_p:last-child]:text-white/70"
          subtitle="Rated 4.8/5 on average by customers who rented with us."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="flex flex-col rounded-2xl border border-white/10 bg-white/5 p-7 backdrop-blur"
            >
              <Quote className="size-8 text-brand" />
              <div className="mt-4 flex gap-0.5" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }, (_, k) => (
                  <Star key={k} className="size-4 fill-brand text-brand" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-[0.95rem] leading-relaxed text-white/85">“{t.text}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
                <span className="grid size-11 place-items-center rounded-full bg-brand font-heading font-bold">
                  {t.name.charAt(0)}
                </span>
                <span>
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block text-xs text-white/60">
                    {t.role} · rented a {t.car}
                  </span>
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
