"use client";

import Link from "next/link";
import { use, useState } from "react";
import { motion } from "framer-motion";
import { CalendarClock, Check, CheckCircle2, Copy, Hourglass, Mail, MapPin, Phone, Printer, UserRound } from "lucide-react";
import { getBooking } from "@/lib/api/bookings";
import { useApi } from "@/hooks/use-api";
import { BOOKING_STATUS_LABELS, carTitle, formatDateTime, formatPrice, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookingStatus } from "@/types/booking";
import { cn } from "@/lib/utils";
import { CarImage } from "@/components/shared/CarImage";

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  CONFIRMED: "bg-green-100 text-green-800 ring-green-200",
  IN_PROGRESS: "bg-sky-100 text-sky-800 ring-sky-200",
  CANCELLED: "bg-red-100 text-red-800 ring-red-200",
  COMPLETED: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function BookingConfirmation({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const booking = useApi(`booking:${reference}`, (signal) => getBooking(decodeURIComponent(reference), signal));
  const [copied, setCopied] = useState(false);

  if (booking.status === "loading") {
    return (
      <div className="mx-auto max-w-4xl space-y-6" aria-busy="true">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }

  if (booking.status === "error") {
    const notFound = booking.error.status === 404;
    return (
      <div className="mx-auto max-w-2xl">
        <ErrorState
          title={notFound ? "Booking not found" : "We couldn't load this booking"}
          message={
            notFound
              ? "We couldn't find a booking with this reference. Please check the reference and try again."
              : booking.error.message
          }
          onRetry={notFound ? undefined : booking.retry}
        />
        <div className="mt-6 text-center">
          <Link href="/booking/find" className="font-semibold text-brand hover:underline">
            Search another reference
          </Link>
        </div>
      </div>
    );
  }

  const b = booking.data;
  const isPending = b.status === "PENDING";

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(b.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-600 p-8 text-center text-white shadow-brand sm:p-10"
      >
        <div aria-hidden="true" className="absolute -top-20 -right-20 size-64 rounded-full bg-white/10" />
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 }}
          className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-white text-brand"
        >
          <CheckCircle2 className="size-9" />
        </motion.span>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
          {isPending ? "Your booking request has been received!" : "Your booking"}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-white/90">
          {isPending
            ? `Thank you, ${b.customer.firstName}. Our team will review your request and contact you shortly to confirm it.`
            : `Hello ${b.customer.firstName}, here are the details of your booking.`}
        </p>
        <div className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-white/15 px-5 py-3 backdrop-blur">
          <span className="text-sm text-white/85">Booking reference</span>
          <span className="font-mono text-xl font-bold tracking-wider">{b.reference}</span>
          <button
            type="button"
            onClick={copyReference}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-white/90"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-3 text-xs text-white/80">Keep this reference — you can use it to retrieve your booking at any time.</p>
      </motion.section>

      <section className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4 sm:px-8">
          <h2 className="font-heading text-lg font-bold text-navy">Booking details</h2>
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase ring-1", STATUS_STYLES[b.status])}>
            {isPending && <Hourglass className="size-3.5" />}
            Status: {BOOKING_STATUS_LABELS[b.status]}
          </span>
        </div>

        <div className="grid gap-0 md:grid-cols-[1fr_1.1fr]">
          <div className="border-border p-6 sm:p-8 md:border-r">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-surface">
              <CarImage src={b.car.mainImageUrl} alt={carTitle(b.car)} sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
            </div>
            <h3 className="mt-4 font-heading text-xl font-extrabold text-navy">{carTitle(b.car)}</h3>
            <p className="text-sm text-ink-muted">
              {b.car.category.name} · {b.car.year} · {TRANSMISSION_LABELS[b.car.transmission]} · {FUEL_LABELS[b.car.fuelType]}
            </p>

            <h3 className="mt-6 mb-3 flex items-center gap-2 text-sm font-bold text-navy">
              <UserRound className="size-4 text-brand" />
              Customer
            </h3>
            <ul className="space-y-1.5 text-sm text-navy/85">
              <li className="font-semibold">
                {b.customer.firstName} {b.customer.lastName}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="size-3.5 text-ink-muted" /> {b.customer.maskedEmail}
              </li>
              <li className="flex items-center gap-2">
                <Phone className="size-3.5 text-ink-muted" /> {b.customer.maskedPhone}
              </li>
            </ul>
            <p className="mt-2 text-xs text-ink-muted">Contact details are partially hidden to protect your privacy.</p>
          </div>

          <div className="p-6 sm:p-8">
            <ol className="relative space-y-6 border-l-2 border-dashed border-brand/30 pl-6">
              <TimelineItem label="Pickup" date={formatDateTime(b.pickupAt)} location={b.pickupLocation} />
              <TimelineItem label="Return" date={formatDateTime(b.returnAt)} location={b.returnLocation} />
            </ol>

            <dl className="mt-8 space-y-3 rounded-2xl bg-surface p-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Daily rate</dt>
                <dd className="font-semibold text-navy">{formatPrice(b.dailyRate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Rental duration</dt>
                <dd className="font-semibold text-navy">
                  {b.rentalDays} {b.rentalDays === 1 ? "day" : "days"}
                </dd>
              </div>
              <div className="flex items-end justify-between border-t border-border pt-3">
                <dt className="font-semibold text-navy">Estimated total</dt>
                <dd className="font-heading text-2xl font-extrabold text-brand">{formatPrice(b.totalPrice)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-ink-muted">
              Payment is made at pickup. A security deposit is pre-authorised when you collect the car.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-6 py-3 text-sm font-semibold text-navy hover:border-navy/40"
        >
          <Printer className="size-4" />
          Print confirmation
        </button>
        <Link
          href="/cars"
          className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-brand hover:bg-brand-600"
        >
          Browse more cars
        </Link>
      </div>
    </div>
  );
}

function TimelineItem({ label, date, location }: { label: string; date: string; location: string }) {
  return (
    <li className="relative">
      <span className="absolute top-0.5 -left-[35px] grid size-6 place-items-center rounded-full bg-brand text-white ring-4 ring-white">
        <CalendarClock className="size-3.5" />
      </span>
      <p className="text-xs font-semibold tracking-wider text-brand uppercase">{label}</p>
      <p className="mt-0.5 font-semibold text-navy">{date}</p>
      <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-muted">
        <MapPin className="size-3.5" /> {location}
      </p>
    </li>
  );
}
