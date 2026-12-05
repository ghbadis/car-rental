import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminIncidents } from "@/components/admin/AdminLists";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Incidents" };

export default function AdminIncidentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminIncidents />
    </Suspense>
  );
}
