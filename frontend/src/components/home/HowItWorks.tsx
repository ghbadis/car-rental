import Link from "next/link";
import { ArrowRight, CarFront, ClipboardCheck, KeyRound, Search } from "lucide-react";

const STEPS = [
  { icon: Search, title: "Browse", text: "Filter our fleet by category, brand, price or fuel type." },
  { icon: CarFront, title: "Select", text: "Check the details, specifications and rental conditions." },
  { icon: ClipboardCheck, title: "Request", text: "Fill in the booking form — no account, no payment upfront." },
  { icon: KeyRound, title: "Drive", text: "We confirm your booking and hand over the keys at pickup." },
];

export function HowItWorks() {
  return (
    <section className="bg-surface py-20">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-brand to-brand-600 p-8 text-white sm:p-12">
          <div aria-hidden="true" className="absolute -right-20 -bottom-28 size-80 rounded-full bg-white/10" />
          <div className="relative grid gap-10 lg:grid-cols-[1fr_2fr] lg:items-center">
            <div>
              <h2 className="font-heading text-3xl font-extrabold sm:text-4xl">Ready to hit the road?</h2>
              <p className="mt-3 text-white/85">Four simple steps between you and your next car.</p>
              <Link
                href="/cars"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand-700 shadow-lg transition hover:bg-navy hover:text-white"
              >
                Find your car
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <ol className="grid gap-4 sm:grid-cols-2">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4 rounded-2xl bg-white/12 p-5 backdrop-blur-sm">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-brand">
                    <Icon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-heading font-bold">
                      {i + 1}. {title}
                    </span>
                    <span className="mt-1 block text-sm text-white/85">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
