import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBookings } from "@/components/admin/AdminBookings";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Reservations" };

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminBookings />
    </Suspense>
  );
}
