import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCarEdit } from "@/components/admin/AdminCarForm";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Edit car" };

export default function AdminEditCarPage({ params }: PageProps<"/admin/cars/[id]/edit">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCarEdit params={params} />
    </Suspense>
  );
}
