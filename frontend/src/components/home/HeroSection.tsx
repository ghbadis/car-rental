"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Headset, ShieldCheck, Star } from "lucide-react";

const TRUST = [
  { icon: ShieldCheck, label: "Secure Service" },
  { icon: Headset, label: "24/7 Support" },
  { icon: Star, label: "Trusted by Thousands" },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-surface">
      {/* Orange corner accent (top-left), as in the reference design */}
      <div aria-hidden="true" className="absolute top-0 -left-16 h-full w-24 rounded-r-[64px] bg-brand max-lg:hidden" />

      {/* Orange panel + skyline on the right */}
      <div aria-hidden="true" className="absolute inset-y-10 right-0 hidden w-[46%] lg:block">
        <div className="absolute inset-0 rounded-l-[80px] bg-gradient-to-br from-brand to-brand-600" />
        <div className="absolute inset-0 overflow-hidden rounded-l-[80px]">
          <Skyline className="absolute inset-x-0 top-[12%] h-[48%] w-full text-white/[0.09]" />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-brand-600 to-transparent" />
        </div>
      </div>

      <div className="container-page relative grid items-center gap-10 py-14 lg:min-h-[560px] lg:grid-cols-[1.05fr_1fr] lg:py-16">
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative z-10 lg:pl-6"
        >
          <span className="mb-5 inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-xs font-semibold tracking-wider text-brand-700 uppercase">
            <span className="size-1.5 rounded-full bg-brand" />
            No account needed · Book in 2 minutes
          </span>
          <h1 className="font-heading text-[2.6rem] leading-[1.05] font-extrabold text-navy sm:text-6xl lg:text-[3.35rem] xl:text-[4rem]">
            Rent Premium Cars
            <span className="mt-1 block text-brand">Easy and Fast</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-navy/75">
            Discover our wide range of vehicles and enjoy a smooth booking experience.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/cars"
              className="group inline-flex items-center gap-3 rounded-full bg-brand py-2 pr-2 pl-7 text-base font-semibold text-white shadow-brand transition-all hover:bg-brand-600 hover:pr-3"
            >
              Browse Cars
              <span className="grid size-9 place-items-center rounded-full border-2 border-white/80 transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="size-4.5" />
              </span>
            </Link>
            <Link
              href="/booking/find"
              className="inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold text-navy underline-offset-4 hover:text-brand hover:underline"
            >
              Already booked? Find your booking
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            {TRUST.map(({ icon: Icon, label }, i) => (
              <li key={label} className="flex items-center gap-2.5 text-sm font-semibold text-navy">
                {i > 0 && <span className="mr-3.5 hidden h-5 w-px bg-navy/20 sm:block" aria-hidden="true" />}
                <Icon className="size-5 text-brand" fill={Icon === Star ? "currentColor" : "none"} />
                {label}
              </li>
            ))}
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 60, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.15 }}
          className="relative z-10"
        >
          <div className="relative mx-auto w-full max-w-[680px] max-lg:rounded-[40px] max-lg:bg-gradient-to-br max-lg:from-brand max-lg:to-brand-600 max-lg:px-4 max-lg:pt-14 max-lg:pb-6 lg:-ml-16 lg:w-[122%] lg:max-w-none">
            <div className="relative aspect-[1400/520]">
              <Image
                src="/hero/hero-suv.png"
                alt="Orange premium SUV available for rent"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="object-contain drop-shadow-[0_28px_24px_rgba(23,32,51,0.45)]"
              />
            </div>
            {/* Ground shadow */}
            <div aria-hidden="true" className="mx-auto -mt-3 h-6 w-[88%] rounded-[100%] bg-navy/35 blur-xl" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Skyline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 300" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <g fill="currentColor">
        <rect x="20" y="140" width="40" height="160" />
        <rect x="68" y="90" width="34" height="210" />
        <rect x="110" y="170" width="46" height="130" />
        <rect x="164" y="60" width="30" height="240" />
        <rect x="172" y="40" width="14" height="20" />
        <rect x="200" y="120" width="52" height="180" />
        <rect x="260" y="150" width="36" height="150" />
        <rect x="304" y="80" width="42" height="220" />
        <rect x="354" y="130" width="30" height="170" />
        <rect x="392" y="30" width="38" height="270" />
        <rect x="404" y="10" width="14" height="20" />
        <rect x="438" y="110" width="50" height="190" />
        <rect x="496" y="160" width="34" height="140" />
        <rect x="538" y="100" width="44" height="200" />
      </g>
    </svg>
  );
}
