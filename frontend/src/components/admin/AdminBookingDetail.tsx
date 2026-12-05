"use client";

import Link from "next/link";
import { use, useState } from "react";
import {
  AlarmClock,
  ArrowLeft,
  CalendarClock,
  FileText,
  Gauge,
  History,
  IdCard,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Undo2,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { downloadContract, downloadInvoice, getAdminBooking, getBookingHistory } from "@/lib/api/admin";
import { CarImage } from "@/components/shared/CarImage";
import { useApi } from "@/hooks/use-api";
import { BOOKING_STATUS_LABELS, carTitle, formatDateTime, formatPrice } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminBooking } from "@/types/admin";
import type { BookingStatus } from "@/types/booking";
import { cn } from "@/lib/utils";
import { AdminPageTitle, BookingStatusBadge, formatInstant } from "./AdminBits";
import { ACTION_LABELS, NEXT_STATUSES, useBookingStatusAction } from "./useBookingStatusAction";
import { BillingSection, BookingIncidents, MileageDialog } from "./BookingOperations";
import { DownloadButton, formatKm } from "./ui";

const ACTION_STYLES: Record<BookingStatus, string> = {
  CONFIRMED: "bg-green-600 text-white hover:bg-green-700",
  IN_PROGRESS: "",
  COMPLETED: "bg-navy text-white hover:bg-navy-700",
  CANCELLED: "bg-white text-red-700 ring-1 ring-red-200 hover:bg-red-50",
  PENDING: "",
};

function Row({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4.5 shrink-0 text-brand" />
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-wide text-ink-muted uppercase">{label}</p>
        <div className="break-words text-navy">{children}</div>
      </div>
    </div>
  );
}

export function AdminBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const result = useApi(`admin:booking:${id}`, (signal) => getAdminBooking(id, signal));
  const [updated, setUpdated] = useState<AdminBooking | null>(null);
  const { busyId, change } = useBookingStatusAction(setUpdated);
  const [dialog, setDialog] = useState<"pickup" | "return" | null>(null);
  // Bumped when something changes the invoice (status, incident charged to the customer).
  const [version, setVersion] = useState(0);
  // Reload the history after each status change.
  const history = useApi(`admin:booking-history:${id}:${updated?.statusChangedAt ?? ""}`, (signal) =>
    getBookingHistory(id, signal),
  );
  const applyUpdate = (b: AdminBooking) => {
    setUpdated(b);
    setDialog(null);
    setVersion((n) => n + 1);
  };

  if (result.status === "loading") return <Skeleton className="h-[520px] rounded-3xl" aria-busy="true" />;
  if (result.status === "error") {
    const notFound = result.error.status === 404 || result.error.status === 400;
    return (
      <ErrorState
        title={notFound ? "Reservation not found" : undefined}
        message={notFound ? "This reservation does not exist." : result.error.message}
        onRetry={notFound ? undefined : result.retry}
      />
    );
  }

  const b = updated?.id === result.data.id ? updated : result.data;
  const actions = NEXT_STATUSES[b.status];
  const busy = busyId === b.id;

  return (
    <>
      <Link
        href="/admin/bookings"
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-navy"
      >
        <ArrowLeft className="size-4" /> All reservations
      </Link>
      <AdminPageTitle
        title={b.reference}
        subtitle={`Received ${formatInstant(b.createdAt)} · last update ${formatInstant(b.updatedAt)}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <BookingStatusBadge status={b.status} />
          {b.late && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-800">
              <AlarmClock className="size-3.5" /> Late return
            </span>
          )}
          {busy && <Loader2 className="size-4 animate-spin text-ink-muted" />}
          {b.status === "CONFIRMED" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setDialog("pickup")}
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              <KeyRound className="size-4" /> Hand over vehicle
            </button>
          )}
          {b.status === "IN_PROGRESS" && (
            <button
              type="button"
              onClick={() => setDialog("return")}
              className="inline-flex items-center gap-1.5 rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy-700"
            >
              <Undo2 className="size-4" /> Record return
            </button>
          )}
          {actions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => change(b, s)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50",
                ACTION_STYLES[s],
              )}
            >
              {ACTION_LABELS[s]}
            </button>
          ))}
        </div>
      </AdminPageTitle>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="font-heading text-lg font-bold text-navy">Customer</h2>
          <Row icon={UserRound} label="Name">
            {b.firstName} {b.lastName}
          </Row>
          <Row icon={Mail} label="Email">
            <a href={`mailto:${b.email}`} className="hover:text-brand hover:underline">
              {b.email}
            </a>
          </Row>
          <Row icon={Phone} label="Phone">
            <a href={`tel:${b.phone}`} className="hover:text-brand hover:underline">
              {b.phone}
            </a>
          </Row>
          <Row icon={IdCard} label="ID / Passport">
            {b.idDocumentNumber ?? <span className="text-ink-muted">Not provided</span>}
          </Row>
        </section>

        <section className="space-y-5 rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="font-heading text-lg font-bold text-navy">Rental</h2>
          <Row icon={CalendarClock} label="Pickup">
            {formatDateTime(b.pickupAt)}
          </Row>
          <Row icon={MapPin} label="Pickup location">
            {b.pickupLocation}
          </Row>
          <Row icon={CalendarClock} label="Return">
            {formatDateTime(b.returnAt)}
          </Row>
          <Row icon={MapPin} label="Return location">
            {b.returnLocation}
          </Row>
        </section>

        <section className="rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="mb-4 font-heading text-lg font-bold text-navy">Vehicle &amp; price</h2>
          <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl bg-surface">
            <CarImage src={b.car.mainImageUrl} alt={carTitle(b.car)} sizes="(min-width: 1024px) 30vw, 100vw" />
          </div>
          <Link href={`/admin/cars/${b.car.id}`} className="font-semibold text-navy hover:text-brand">
            {carTitle(b.car)} {b.car.trimLevel && <span className="font-normal text-ink-muted">{b.car.trimLevel}</span>}
          </Link>
          <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Daily rate</dt>
              <dd className="text-navy tabular-nums">{formatPrice(b.dailyRate)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Days</dt>
              <dd className="text-navy tabular-nums">{b.rentalDays}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
              <dt className="text-navy">Total</dt>
              <dd className="text-brand tabular-nums">{formatPrice(b.totalPrice)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
            <Gauge className="size-5 text-brand" /> Handover, mileage &amp; documents
          </h2>
          <div className="flex flex-wrap gap-2">
            {b.actualPickupAt && (
              <DownloadButton onDownload={() => downloadContract(b.id)} className="h-9">
                Contract (PDF)
              </DownloadButton>
            )}
            {b.status !== "PENDING" && b.status !== "CANCELLED" && (
              <DownloadButton onDownload={() => downloadInvoice(b.id)} className="h-9">
                Invoice (PDF)
              </DownloadButton>
            )}
          </div>
        </div>
        {b.actualPickupAt ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Handed over", formatInstant(b.actualPickupAt)],
              ["Start mileage", formatKm(b.startMileage)],
              ["Returned", b.actualReturnAt ? formatInstant(b.actualReturnAt) : "Still out"],
              ["End mileage", formatKm(b.endMileage)],
              ["Distance", formatKm(b.distanceKm)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface px-4 py-3">
                <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
                <dd className="font-semibold text-navy tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <FileText className="size-4" />
            {b.status === "CONFIRMED"
              ? "When the customer collects the car, use “Hand over vehicle”: the start mileage is recorded and the rental contract is generated."
              : b.status === "PENDING"
                ? "Confirm the reservation first. The contract is generated at vehicle handover."
                : "The vehicle was never handed over."}
          </p>
        )}
      </section>

      {b.status !== "PENDING" && (
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <BillingSection booking={b} version={version} />
          <BookingIncidents booking={b} carTitle={carTitle(b.car)} onChanged={() => setVersion((n) => n + 1)} />
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-card">
        <h2 className="mb-5 flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <History className="size-5 text-brand" /> History
        </h2>
        <ol className="space-y-4 border-l-2 border-border pl-5">
          <li className="relative">
            <span className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-slate-300 ring-4 ring-white" />
            <p className="text-sm text-navy">
              Request received from <span className="font-semibold">{b.firstName} {b.lastName}</span> (website)
            </p>
            <p className="text-xs text-ink-muted">{formatInstant(b.createdAt)}</p>
          </li>
          {history.status === "loading" && (
            <li>
              <Skeleton className="h-10 w-72" />
            </li>
          )}
          {history.status === "error" && (
            <li className="text-sm text-destructive">Could not load the history: {history.error.message}</li>
          )}
          {history.status === "success" &&
            history.data.map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-brand ring-4 ring-white" />
                <p className="text-sm text-navy">
                  <span className="font-semibold">{h.changedBy.fullName}</span>{" "}
                  <span className="text-ink-muted">@{h.changedBy.username}</span> changed the status from{" "}
                  {BOOKING_STATUS_LABELS[h.fromStatus].toLowerCase()} to{" "}
                  <span className="font-semibold">{BOOKING_STATUS_LABELS[h.toStatus].toLowerCase()}</span>
                </p>
                <p className="text-xs text-ink-muted">{formatInstant(h.changedAt)}</p>
              </li>
            ))}
        </ol>
      </section>

      {dialog && <MileageDialog booking={b} mode={dialog} onClose={() => setDialog(null)} onDone={applyUpdate} />}
    </>
  );
}
