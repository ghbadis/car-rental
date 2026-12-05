import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminMaintenance } from "@/components/admin/AdminLists";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Maintenance" };

export default function AdminMaintenancePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminMaintenance />
    </Suspense>
  );
}
