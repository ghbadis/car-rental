"use client";

import Link from "next/link";
import { useState } from "react";
import { AlarmClock, Check, ChevronRight, Loader2, Search, X } from "lucide-react";
import { getAdminBookings } from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { BOOKING_STATUS_LABELS, carTitle, formatPrice } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/cars/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminBooking } from "@/types/admin";
import type { BookingStatus } from "@/types/booking";
import { cn } from "@/lib/utils";
import { AdminPageTitle, BookingStatusBadge, formatInstant, shortDateTime } from "./AdminBits";
import { useBookingStatusAction } from "./useBookingStatusAction";
import { useUrlFilters } from "./useUrlFilters";

const STATUSES = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const satisfies readonly BookingStatus[];
/** Tab values: a status, or LATE (vehicles still out after their planned return). */
const FILTERS = [...STATUSES, "LATE"] as const;
const PAGE_SIZE = 15;

export function AdminBookings() {
  const { filter: status, search, page, searchInput, setSearchInput, update } = useUrlFilters("status", FILTERS);
  const late = status === "LATE";
  const [overrides, setOverrides] = useState<Record<number, AdminBooking>>({});

  const result = useApi(`admin:bookings:${status ?? ""}:${search}:${page}`, (signal) =>
    getAdminBookings({ status: late ? undefined : status, late: late || undefined, search, page, size: PAGE_SIZE }, signal),
  );
  const { busyId, change } = useBookingStatusAction((b) => setOverrides((o) => ({ ...o, [b.id]: b })));

  const tabs: { value?: (typeof FILTERS)[number]; label: string }[] = [
    { label: "All" },
    ...STATUSES.map((s) => ({ value: s, label: BOOKING_STATUS_LABELS[s] })),
    { value: "LATE", label: "Late returns" },
  ];

  return (
    <>
      <AdminPageTitle title="Reservations" subtitle="Confirm requests, hand over vehicles, record returns and follow late rentals." />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter by status">
          {tabs.map((t) => {
            const active = t.value === status;
            return (
              <button
                key={t.label}
                type="button"
                aria-pressed={active}
                onClick={() => update({ filter: t.value, page: 0 })}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                  active ? "bg-navy text-white" : "bg-white text-navy ring-1 ring-border hover:ring-navy/30",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Reference, name, email, phone, car…"
            aria-label="Search reservations"
            maxLength={80}
            className="h-11 w-full rounded-xl border border-input bg-white pr-4 pl-10 text-sm text-navy outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </div>
      </div>

      {result.status === "loading" && <Skeleton className="h-96 rounded-2xl" />}
      {result.status === "error" && <ErrorState message={result.error.message} onRetry={result.retry} />}
      {result.status === "success" && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-card">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="border-b border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Car</th>
                  <th className="px-5 py-3">Period</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Handled by</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.data.content.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-14 text-center text-ink-muted">
                      No reservations match these filters.
                    </td>
                  </tr>
                )}
                {result.data.content.map((row) => {
                  const b = overrides[row.id] ?? row;
                  const busy = busyId === b.id;
                  return (
                    <tr key={b.id} className="hover:bg-surface/60">
                      <td className="px-5 py-4">
                        <Link href={`/admin/bookings/${b.id}`} className="font-mono font-semibold text-navy hover:text-brand">
                          {b.reference}
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-navy">
                          {b.firstName} {b.lastName}
                        </p>
                        <p className="text-xs text-ink-muted">{b.email}</p>
                      </td>
                      <td className="px-5 py-4 text-navy">{carTitle(b.car)}</td>
                      <td className="px-5 py-4 text-xs text-navy">
                        <p>{shortDateTime(b.pickupAt)}</p>
                        <p className="text-ink-muted">→ {shortDateTime(b.returnAt)}</p>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-navy tabular-nums">
                        {formatPrice(b.totalPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1">
                          <BookingStatusBadge status={b.status} />
                          {b.late && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                              <AlarmClock className="size-3.5" /> Late
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {b.statusChangedBy ? (
                          <>
                            <p className="font-semibold text-navy">{b.statusChangedBy.fullName}</p>
                            {b.statusChangedAt && <p className="text-ink-muted">{formatInstant(b.statusChangedAt)}</p>}
                          </>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {busy && <Loader2 className="size-4 animate-spin text-ink-muted" />}
                          {b.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => change(b, "CONFIRMED")}
                                className="grid size-8 place-items-center rounded-lg bg-green-50 text-green-700 hover:bg-green-100 disabled:opacity-50"
                                title="Confirm"
                                aria-label={`Confirm ${b.reference}`}
                              >
                                <Check className="size-4" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => change(b, "CANCELLED")}
                                className="grid size-8 place-items-center rounded-lg bg-red-50 text-red-700 hover:bg-red-100 disabled:opacity-50"
                                title="Cancel"
                                aria-label={`Cancel ${b.reference}`}
                              >
                                <X className="size-4" />
                              </button>
                            </>
                          )}
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-navy"
                            aria-label={`Open ${b.reference}`}
                          >
                            <ChevronRight className="size-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <p className="text-sm text-ink-muted">
              {result.data.totalElements} reservation{result.data.totalElements === 1 ? "" : "s"}
            </p>
            <Pagination page={page} totalPages={result.data.totalPages} onPageChange={(p) => update({ page: p })} />
          </div>
        </>
      )}
    </>
  );
}
