import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminContracts } from "@/components/admin/AdminLists";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Contracts" };

export default function AdminContractsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminContracts />
    </Suspense>
  );
}
