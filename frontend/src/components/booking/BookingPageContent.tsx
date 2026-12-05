"use client";

import Link from "next/link";
import { use } from "react";
import { ArrowLeft, CarFront } from "lucide-react";
import { getCar } from "@/lib/api/cars";
import { useApi } from "@/hooks/use-api";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import { carTitle } from "@/lib/format";
import { BookingForm } from "./BookingForm";

export function BookingPageContent({ params }: { params: Promise<{ carId: string }> }) {
  const { carId } = use(params);
  const validId = /^\d+$/.test(carId);
  const car = useApi(`car:${carId}`, (signal) =>
    validId ? getCar(carId, signal) : Promise.reject(new Error("invalid id")),
  );

  if (car.status === "loading") {
    return (
      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]" aria-busy="true">
        <div className="space-y-6">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <Skeleton className="h-[520px] rounded-3xl" />
      </div>
    );
  }

  if (car.status === "error") {
    const notFound = !validId || car.error.status === 404;
    return (
      <ErrorState
        title={notFound ? "Car not found" : "We couldn't load this car"}
        message={notFound ? "The vehicle you selected doesn't exist. Please choose another car." : car.error.message}
        onRetry={notFound ? undefined : car.retry}
      />
    );
  }

  if (car.data.availability !== "AVAILABLE") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-white px-6 py-16 text-center">
        <CarFront className="size-10 text-brand" />
        <h2 className="font-heading text-xl font-bold text-navy">{carTitle(car.data)} is not available</h2>
        <p className="max-w-md text-sm text-ink-muted">
          This vehicle can&apos;t be booked at the moment. Browse our other available cars — we have plenty of great options.
        </p>
        <Link
          href="/cars?availability=AVAILABLE"
          className="mt-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white shadow-brand hover:bg-brand-600"
        >
          See available cars
        </Link>
      </div>
    );
  }

  return (
    <>
      <Link
        href={`/cars/${car.data.id}`}
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-navy/70 transition hover:text-brand"
      >
        <ArrowLeft className="size-4" />
        Back to {carTitle(car.data)}
      </Link>
      <BookingForm car={car.data} />
    </>
  );
}
