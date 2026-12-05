"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarCheck, Cog, Fuel, Users } from "lucide-react";
import type { CarSummary } from "@/types/car";
import { carTitle, formatPrice, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/format";
import { AvailabilityBadge, Rating } from "./CarBits";
import { cn } from "@/lib/utils";
import { CarImage } from "@/components/shared/CarImage";

export function CarCard({ car, index = 0, priority = false }: { car: CarSummary; index?: number; priority?: boolean }) {
  const bookable = car.availability === "AVAILABLE";
  const title = carTitle(car);

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: Math.min(index, 5) * 0.06, ease: "easeOut" }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-shadow duration-300 hover:shadow-card-hover"
    >
      <Link href={`/cars/${car.id}`} className="relative block aspect-[16/10] overflow-hidden bg-surface" tabIndex={-1}>
        <CarImage
          src={car.mainImageUrl}
          alt={`${title} ${car.year}`}
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <AvailabilityBadge value={car.availability} />
          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-navy shadow-sm backdrop-blur">
            {car.category.name}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-heading text-lg font-bold text-navy">
              <Link href={`/cars/${car.id}`} className="hover:text-brand">
                {title}
              </Link>
            </h3>
            <span className="shrink-0 text-sm font-medium text-ink-muted">{car.year}</span>
          </div>
          <Rating rating={car.rating} reviews={car.reviewCount} className="mt-1" />
        </div>

        <ul className="grid grid-cols-3 gap-2 text-[0.8rem] text-navy/80">
          <li className="flex items-center gap-1.5">
            <Users className="size-4 text-ink-muted" aria-hidden="true" />
            {car.seats} Seats
          </li>
          <li className="flex items-center gap-1.5">
            <Cog className="size-4 text-ink-muted" aria-hidden="true" />
            {TRANSMISSION_LABELS[car.transmission]}
          </li>
          <li className="flex items-center gap-1.5">
            <Fuel className="size-4 text-ink-muted" aria-hidden="true" />
            {FUEL_LABELS[car.fuelType]}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
          <p className="leading-none">
            <span className="font-heading text-2xl font-extrabold text-brand">{formatPrice(car.pricePerDay)}</span>
            <span className="ml-1 text-sm text-ink-muted">/ day</span>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/cars/${car.id}`}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-navy/15 text-sm font-semibold text-navy transition-colors hover:border-navy/40 hover:bg-surface"
          >
            View Details
          </Link>
          {bookable ? (
            <Link
              href={`/booking/${car.id}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-sm font-semibold text-white shadow-brand transition-colors hover:bg-brand-600"
            >
              <CalendarCheck className="size-4" />
              Select Car
            </Link>
          ) : (
            <span
              className={cn(
                "inline-flex h-10 cursor-not-allowed items-center justify-center rounded-xl bg-muted text-sm font-semibold text-ink-muted",
              )}
              aria-disabled="true"
              title="This vehicle is not available for booking right now"
            >
              Not available
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
}
