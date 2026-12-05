import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCarCreate } from "@/components/admin/AdminCarForm";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Add a car" };

export default function AdminNewCarPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCarCreate />
    </Suspense>
  );
}
