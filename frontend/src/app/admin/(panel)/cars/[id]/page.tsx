import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCarHistory } from "@/components/admin/AdminCarHistory";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Vehicle history" };

export default function AdminCarHistoryPage({ params }: PageProps<"/admin/cars/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCarHistory params={params} />
    </Suspense>
  );
}
