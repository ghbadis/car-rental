import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCustomerDetail } from "@/components/admin/AdminCustomers";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Customer" };

export default function AdminCustomerPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCustomerDetail />
    </Suspense>
  );
}
