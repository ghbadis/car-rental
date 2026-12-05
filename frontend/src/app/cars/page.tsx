import type { Metadata } from "next";
import { Suspense } from "react";
import { CarCatalog } from "@/components/cars/CarCatalog";
import { CarGridSkeleton } from "@/components/cars/CarGrid";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "Our Cars",
  description: "Browse our fleet of premium rental cars. Filter by category, brand, transmission, fuel type and price.",
};

export default function CarsPage() {
  return (
    <>
      <PageHeader
        title="Our Cars"
        subtitle="Choose from our amazing collection of vehicles — filter, compare and select your perfect car."
        crumbs={[{ href: "/", label: "Home" }, { label: "Cars" }]}
      />
      <div className="bg-surface">
        {/* useSearchParams() needs a Suspense boundary so the rest of the page can be prerendered. */}
        <Suspense
          fallback={
            <div className="container-page py-10">
              <CarGridSkeleton count={6} />
            </div>
          }
        >
          <CarCatalog />
        </Suspense>
      </div>
    </>
  );
}
