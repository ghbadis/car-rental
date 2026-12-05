import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingConfirmation } from "@/components/booking/BookingConfirmation";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Booking confirmation",
  robots: { index: false },
};


export default function BookingConfirmationPage({ params }: PageProps<"/booking/confirmation/[reference]">) {
  return (
    <div className="bg-surface">
      <div className="container-page py-10 sm:py-14">
        <Suspense fallback={<Skeleton className="mx-auto h-96 max-w-4xl rounded-3xl" />}>
          <BookingConfirmation params={params} />
        </Suspense>
      </div>
    </div>
  );
}
