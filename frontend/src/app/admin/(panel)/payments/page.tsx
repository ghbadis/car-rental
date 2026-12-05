import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPayments } from "@/components/admin/AdminLists";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Payments" };

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminPayments />
    </Suspense>
  );
}
