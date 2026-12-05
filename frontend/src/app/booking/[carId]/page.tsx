import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingPageContent } from "@/components/booking/BookingPageContent";
import { PageHeader } from "@/components/shared/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Book your car",
  robots: { index: false },
};

export default function BookingPage({ params }: PageProps<"/booking/[carId]">) {
  return (
    <>
      <PageHeader
        title="Complete your booking"
        subtitle="Fill in your details and rental dates. No account needed — it only takes a minute."
        crumbs={[{ href: "/", label: "Home" }, { href: "/cars", label: "Cars" }, { label: "Booking" }]}
      />
      <div className="bg-surface">
        <div className="container-page py-10">
          <Suspense fallback={<Skeleton className="h-[520px] rounded-3xl" />}>
            <BookingPageContent params={params} />
          </Suspense>
        </div>
      </div>
    </>
  );
}
