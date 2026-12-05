"use client";

import Link from "next/link";
import { use } from "react";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarRange,
  Check,
  Cog,
  DoorOpen,
  Fuel,
  Gauge,
  Luggage,
  Palette,
  ShieldCheck,
  Snowflake,
  Users,
  Wallet,
  Zap,
  CircleUserRound,
  Route,
} from "lucide-react";
import { getCar } from "@/lib/api/cars";
import { useApi } from "@/hooks/use-api";
import { carTitle, formatPrice, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { AvailabilityBadge, Rating } from "./CarBits";
import { CarGallery } from "./CarGallery";

export function CarDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const validId = /^\d+$/.test(id);
  const car = useApi(`car:${id}`, (signal) =>
    validId ? getCar(id, signal) : Promise.reject(new Error("invalid id")),
  );

  if (car.status === "loading") return <CarDetailsSkeleton />;
  if (car.status === "error") {
    const notFound = car.error.status === 404 || !validId;
    return (
      <div className="container-page py-16">
        <ErrorState
          title={notFound ? "Car not found" : "We couldn't load this car"}
          message={notFound ? "This vehicle doesn't exist or is no longer in our fleet." : car.error.message}
          onRetry={notFound ? undefined : car.retry}
        />
        <div className="mt-6 text-center">
          <Link href="/cars" className="font-semibold text-brand hover:underline">
            Back to all cars
          </Link>
        </div>
      </div>
    );
  }

  const c = car.data;
  const title = carTitle(c);
  const bookable = c.availability === "AVAILABLE";

  const specs = [
    { icon: Users, label: "Seats", value: `${c.seats}` },
    { icon: DoorOpen, label: "Doors", value: `${c.doors}` },
    { icon: Cog, label: "Transmission", value: TRANSMISSION_LABELS[c.transmission] },
    { icon: Fuel, label: "Fuel", value: FUEL_LABELS[c.fuelType] },
    { icon: Gauge, label: "Engine", value: c.engine },
    { icon: Zap, label: "Power", value: `${c.horsepower} hp` },
    { icon: Luggage, label: "Luggage", value: `${c.luggageCapacity} L` },
    { icon: Palette, label: "Color", value: c.color },
    { icon: Snowflake, label: "Air conditioning", value: c.airConditioning ? "Yes" : "No" },
    { icon: CalendarRange, label: "Year", value: `${c.year}` },
  ];

  const rc = c.rentalConditions;
  const conditions = [
    { icon: CircleUserRound, title: "Minimum driver age", text: `${rc.minDriverAge} years, with a driving licence held for at least 2 years.` },
    { icon: Wallet, title: "Security deposit", text: `${formatPrice(rc.depositAmount)} pre-authorised at pickup and released after return.` },
    {
      icon: Route,
      title: "Mileage",
      text: rc.mileageLimitKmPerDay ? `${rc.mileageLimitKmPerDay} km included per day.` : "Unlimited mileage included.",
    },
    { icon: CalendarRange, title: "Rental duration", text: `From 1 day up to ${rc.maxRentalDays} days. Each started 24h period counts as a day.` },
    { icon: Fuel, title: "Fuel policy", text: c.fuelType === "ELECTRIC" ? "Return with at least 20% battery charge." : "Full to full — return the car with a full tank." },
    { icon: ShieldCheck, title: "Insurance", text: "Third-party liability and 24/7 roadside assistance included." },
  ];

  return (
    <div className="bg-surface">
      <div className="container-page py-8 sm:py-10">
        <Link
          href="/cars"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-navy/70 transition hover:text-brand"
        >
          <ArrowLeft className="size-4" />
          Back to all cars
        </Link>

        <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
          <div className="space-y-8">
            <CarGallery images={c.images} alt={`${title} ${c.year}`} />

            <section className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-heading text-xl font-bold text-navy">About this car</h2>
              <p className="mt-3 leading-relaxed text-navy/75">{c.description}</p>
              {c.features.length > 0 && (
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {c.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-navy/85">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-50 text-brand">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-heading text-xl font-bold text-navy">Technical specifications</h2>
              <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {specs.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-xl bg-surface p-4">
                    <Icon className="mb-2 size-5 text-brand" />
                    <dt className="text-xs text-ink-muted">{label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-navy">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="conditions" className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-heading text-xl font-bold text-navy">Rental conditions</h2>
              <ul className="mt-5 grid gap-5 sm:grid-cols-2">
                {conditions.map(({ icon: Icon, title: t, text }) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
                      <Icon className="size-5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-navy">{t}</span>
                      <span className="mt-0.5 block text-sm text-ink-muted">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-3xl border border-border bg-white p-6 shadow-card-hover sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <AvailabilityBadge value={c.availability} />
                <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                  {c.category.name}
                </span>
              </div>
              <h1 className="mt-4 font-heading text-3xl font-extrabold text-navy">{title}</h1>
              <p className="mt-1 text-ink-muted">
                {c.trimLevel ? `${c.trimLevel} · ` : ""}
                {c.year}
              </p>
              <Rating rating={c.rating} reviews={c.reviewCount} className="mt-3" />

              <div className="my-6 grid grid-cols-3 gap-2 border-y border-border py-5 text-center text-sm">
                <div>
                  <Users className="mx-auto mb-1 size-5 text-ink-muted" />
                  {c.seats} Seats
                </div>
                <div>
                  <Cog className="mx-auto mb-1 size-5 text-ink-muted" />
                  {TRANSMISSION_LABELS[c.transmission]}
                </div>
                <div>
                  <Fuel className="mx-auto mb-1 size-5 text-ink-muted" />
                  {FUEL_LABELS[c.fuelType]}
                </div>
              </div>

              <p className="text-sm text-ink-muted">Daily rental price</p>
              <p className="mt-1 leading-none">
                <span className="font-heading text-4xl font-extrabold text-brand">{formatPrice(c.pricePerDay)}</span>
                <span className="ml-1 text-ink-muted">/ day</span>
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Deposit {formatPrice(rc.depositAmount)} · {rc.mileageLimitKmPerDay ? `${rc.mileageLimitKmPerDay} km/day` : "Unlimited km"}
              </p>

              {bookable ? (
                <Link
                  href={`/booking/${c.id}`}
                  className="mt-6 flex h-13 items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white shadow-brand transition hover:bg-brand-600"
                >
                  <CalendarCheck className="size-5" />
                  Select This Car
                </Link>
              ) : (
                <div className="mt-6 rounded-xl bg-muted p-4 text-center text-sm text-ink-muted">
                  This vehicle is currently{" "}
                  <strong className="text-navy">{c.availability === "MAINTENANCE" ? "under maintenance" : "unavailable"}</strong>.
                  <Link href="/cars?availability=AVAILABLE" className="mt-2 block font-semibold text-brand hover:underline">
                    See available cars
                  </Link>
                </div>
              )}
              <p className="mt-4 text-center text-xs text-ink-muted">No account required · No payment now</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function CarDetailsSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true">
      <div className="grid gap-8 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="aspect-[16/10] rounded-3xl" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="aspect-[16/10] rounded-xl" />
            ))}
          </div>
        </div>
        <Skeleton className="h-[420px] rounded-3xl" />
      </div>
    </div>
  );
}
