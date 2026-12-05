"use client";

import Link from "next/link";
import {
  AlarmClock,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CarFront,
  Hourglass,
  KeyRound,
  ShieldAlert,
  Wallet,
  Wrench,
} from "lucide-react";
import { getDashboard } from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { BOOKING_STATUS_LABELS, carTitle, formatPrice } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookingStatus } from "@/types/booking";
import { AdminPageTitle, BookingStatusBadge, formatInstant, StatCard } from "./AdminBits";

const STATUS_ORDER: BookingStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const STATUS_BAR: Record<BookingStatus, string> = {
  PENDING: "bg-amber-400",
  CONFIRMED: "bg-green-500",
  IN_PROGRESS: "bg-sky-500",
  COMPLETED: "bg-slate-400",
  CANCELLED: "bg-red-400",
};

export function AdminDashboard() {
  const dashboard = useApi("admin:dashboard", getDashboard);

  if (dashboard.status === "loading") {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }
  if (dashboard.status === "error") {
    return <ErrorState message={dashboard.error.message} onRetry={dashboard.retry} />;
  }

  const d = dashboard.data;
  const pending = d.bookingsByStatus.PENDING ?? 0;

  return (
    <>
      <AdminPageTitle title="Dashboard" subtitle="Overview of reservations and fleet." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reservations" value={d.totalBookings} icon={CalendarCheck} />
        <StatCard
          label="Awaiting review"
          value={pending}
          hint={pending ? "Pending requests to confirm or cancel" : "Nothing to review"}
          icon={Hourglass}
          accent="bg-amber-100 text-amber-700"
        />
        <StatCard
          label="Revenue"
          value={formatPrice(d.confirmedRevenue)}
          hint={`${formatPrice(d.collectedThisMonth)} collected this month`}
          icon={Wallet}
          accent="bg-green-100 text-green-700"
          href="/admin/payments"
        />
        <StatCard
          label="Fleet available"
          value={`${d.availableCars} / ${d.totalCars}`}
          hint={`${d.upcomingPickups} confirmed pickup(s) in the next 7 days`}
          icon={CarFront}
          accent="bg-navy/10 text-navy"
          href="/admin/cars"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="On rental"
          value={d.activeRentals}
          hint="Vehicles currently with customers"
          icon={KeyRound}
          accent="bg-sky-100 text-sky-700"
          href="/admin/bookings?status=IN_PROGRESS"
        />
        <StatCard
          label="Late returns"
          value={d.lateReturns}
          hint={d.lateReturns ? "Past their planned return date" : "No vehicle overdue"}
          icon={AlarmClock}
          accent={d.lateReturns ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}
          href="/admin/bookings?status=LATE"
        />
        <StatCard
          label="Open incidents"
          value={d.openIncidents}
          hint="Damage, breakdowns, complaints"
          icon={ShieldAlert}
          accent="bg-amber-100 text-amber-700"
          href="/admin/incidents"
        />
        <StatCard
          label="Service due"
          value={d.maintenanceDue}
          hint="Next service within 7 days"
          icon={Wrench}
          accent="bg-violet-100 text-violet-700"
          href="/admin/maintenance"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="mb-5 font-heading text-lg font-bold text-navy">Reservations by status</h2>
          <ul className="space-y-4">
            {STATUS_ORDER.map((s) => {
              const count = d.bookingsByStatus[s] ?? 0;
              const pct = d.totalBookings ? Math.round((count / d.totalBookings) * 100) : 0;
              return (
                <li key={s}>
                  <Link href={`/admin/bookings?status=${s}`} className="group block">
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-semibold text-navy group-hover:text-brand">{BOOKING_STATUS_LABELS[s]}</span>
                      <span className="text-ink-muted tabular-nums">
                        {count} · {pct}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                      <div className={`h-full rounded-full ${STATUS_BAR[s]}`} style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-white shadow-card xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="font-heading text-lg font-bold text-navy">Latest reservations</h2>
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
            >
              View all <ArrowRight className="size-4" />
            </Link>
          </div>
          {d.recentBookings.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-ink-muted">No reservations yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.recentBookings.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/admin/bookings/${b.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-4 hover:bg-surface"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
                      <CalendarClock className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-navy">
                        {b.firstName} {b.lastName} · <span className="font-normal">{carTitle(b.car)}</span>
                      </p>
                      <p className="text-xs text-ink-muted">
                        <span className="font-mono">{b.reference}</span> · received {formatInstant(b.createdAt)}
                      </p>
                    </div>
                    <span className="font-semibold text-navy tabular-nums">{formatPrice(b.totalPrice)}</span>
                    <BookingStatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
