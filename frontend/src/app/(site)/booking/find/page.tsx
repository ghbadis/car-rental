import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { FindBookingForm } from "@/components/booking/FindBookingForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Find my booking",
  description: "Retrieve your booking confirmation with your booking reference.",
};

export default function FindBookingPage() {
  return (
    <>
      <PageHeader
        title="Find my booking"
        subtitle="Enter the reference you received after submitting your request to see its details and status."
        crumbs={[{ href: "/", label: "Home" }, { label: "Find my booking" }]}
      />
      <div className="bg-surface">
        <div className="container-page py-14">
          <div className="mx-auto max-w-2xl rounded-3xl border border-border bg-white p-8 shadow-card sm:p-10">
            <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand">
              <Ticket className="size-7" />
            </span>
            <h2 className="mb-1 font-heading text-2xl font-extrabold text-navy">Retrieve your confirmation</h2>
            <p className="mb-6 text-sm text-ink-muted">
              Your reference looks like <span className="font-mono font-semibold text-navy">CR-7K2M9QXA</span>. It was
              shown on the confirmation page after your booking request.
            </p>
            <FindBookingForm />
            <p className="mt-8 border-t border-border pt-6 text-sm text-ink-muted">
              Lost your reference? Call us at{" "}
              <a href={SITE.phoneHref} className="font-semibold text-brand hover:underline">
                {SITE.phone}
              </a>{" "}
              or <Link href="/contact" className="font-semibold text-brand hover:underline">contact our team</Link>.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
