import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminReports } from "@/components/admin/AdminReports";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminReports />
    </Suspense>
  );
}
