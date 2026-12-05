import { Suspense } from "react";
import { CarDetails } from "@/components/cars/CarDetails";
import { Skeleton } from "@/components/ui/skeleton";

export default function CarDetailsPage({ params }: PageProps<"/cars/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <Skeleton className="aspect-[16/7] rounded-3xl" />
        </div>
      }
    >
      <CarDetails params={params} />
    </Suspense>
  );
}
