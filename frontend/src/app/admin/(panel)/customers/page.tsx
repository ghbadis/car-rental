import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCustomers } from "@/components/admin/AdminCustomers";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Customers" };

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminCustomers />
    </Suspense>
  );
}
