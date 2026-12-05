import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCars } from "@/components/admin/AdminCars";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Cars" };

export default function AdminCarsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCars />
    </Suspense>
  );
}
