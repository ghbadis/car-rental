import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBookingDetail } from "@/components/admin/AdminBookingDetail";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Reservation" };

export default function AdminBookingPage({ params }: PageProps<"/admin/bookings/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <AdminBookingDetail params={params} />
    </Suspense>
  );
}
