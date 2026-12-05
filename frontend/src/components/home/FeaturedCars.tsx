"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getFeaturedCars } from "@/lib/api/cars";
import { useApi } from "@/hooks/use-api";
import { CarGrid, CarGridSkeleton } from "@/components/cars/CarGrid";
import { ErrorState } from "@/components/shared/ErrorState";
import { SectionHeading } from "./SectionHeading";

export function FeaturedCars() {
  const featured = useApi("featured-cars", (signal) => getFeaturedCars(signal));

  return (
    <section className="bg-surface py-20" id="featured">
      <div className="container-page">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            eyebrow="Featured fleet"
            title="Our Cars"
            subtitle="Choose from our amazing collection of vehicles"
          />
          <Link
            href="/cars"
            className="inline-flex items-center gap-2 rounded-full border border-navy/15 bg-white px-5 py-2.5 text-sm font-semibold text-navy shadow-sm transition hover:border-brand hover:text-brand"
          >
            View all cars
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {featured.status === "loading" && <CarGridSkeleton count={6} />}
        {featured.status === "error" && (
          <ErrorState
            title="We couldn't load our featured cars"
            message={featured.error.message}
            onRetry={featured.retry}
          />
        )}
        {featured.status === "success" && <CarGrid cars={featured.data} />}
      </div>
    </section>
  );
}
