"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarCheck, ChevronRight, Mail, Phone, Route, Search, Wallet } from "lucide-react";
import { getCustomer, getCustomers } from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { carTitle, formatPrice } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/cars/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminPageTitle, BookingStatusBadge, formatInstant, shortDateTime, StatCard } from "./AdminBits";
import { formatKm, SectionCard } from "./ui";
import { useUrlFilters } from "./useUrlFilters";

const PAGE_SIZE = 20;

const detailHref = (email: string) => `/admin/customers/detail?email=${encodeURIComponent(email)}`;

export function AdminCustomers() {
  const { search, page, searchInput, setSearchInput, update } = useUrlFilters("none", [] as const);
  const result = useApi(`admin:customers:${search}:${page}`, (signal) =>
    getCustomers({ search, page, size: PAGE_SIZE }, signal),
  );

  return (
    <>
      <AdminPageTitle title="Customers" subtitle="Everyone who has booked, grouped by e-mail address, with their rental history." />
      <div className="mb-5 flex justify-end">
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Name, e-mail or phone…"
            aria-label="Search customers"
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
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3 text-right">Reservations</th>
                  <th className="px-5 py-3 text-right">Total spent</th>
                  <th className="px-5 py-3">Last reservation</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.data.content.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-14 text-center text-ink-muted">
                      No customer found.
                    </td>
                  </tr>
                )}
                {result.data.content.map((c) => (
                  <tr key={c.email} className="hover:bg-surface/60">
                    <td className="px-5 py-3.5">
                      <Link href={detailHref(c.email)} className="font-semibold text-navy hover:text-brand">
                        {c.firstName} {c.lastName}
                      </Link>
                      <p className="text-xs text-ink-muted">{c.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-navy">{c.phone}</td>
                    <td className="px-5 py-3.5 text-right text-navy tabular-nums">{c.bookings}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-navy tabular-nums">{formatPrice(c.totalSpent)}</td>
                    <td className="px-5 py-3.5 text-xs text-navy">{formatInstant(c.lastBookingAt)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={detailHref(c.email)}
                        aria-label={`Open ${c.firstName} ${c.lastName}`}
                        className="inline-grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-navy"
                      >
                        <ChevronRight className="size-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <p className="text-sm text-ink-muted">
              {result.data.totalElements} customer{result.data.totalElements === 1 ? "" : "s"}
            </p>
            <Pagination page={page} totalPages={result.data.totalPages} onPageChange={(p) => update({ page: p })} />
          </div>
        </>
      )}
    </>
  );
}

export function AdminCustomerDetail() {
  const email = useSearchParams().get("email") ?? "";
  const result = useApi(`admin:customer:${email}`, (signal) => getCustomer(email, signal));

  const back = (
    <Link href="/admin/customers" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-navy">
      <ArrowLeft className="size-4" /> All customers
    </Link>
  );

  if (!email) return <>{back}<ErrorState title="Customer not found" message="No customer selected." /></>;
  if (result.status === "loading") return <Skeleton className="h-[520px] rounded-3xl" aria-busy="true" />;
  if (result.status === "error") {
    const notFound = result.error.status === 404 || result.error.status === 400;
    return (
      <>
        {back}
        <ErrorState
          title={notFound ? "Customer not found" : undefined}
          message={notFound ? "No reservation was made with this e-mail address." : result.error.message}
          onRetry={notFound ? undefined : result.retry}
        />
      </>
    );
  }

  const { customer: c, bookings, distanceKm } = result.data;

  return (
    <>
      {back}
      <AdminPageTitle title={`${c.firstName} ${c.lastName}`} subtitle={`First reservation ${formatInstant(bookings.reduce((min, b) => (b.createdAt < min ? b.createdAt : min), c.lastBookingAt))}`}>
        <div className="flex flex-wrap gap-2 text-sm">
          <a href={`mailto:${c.email}`} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 font-semibold text-navy ring-1 ring-border hover:bg-white">
            <Mail className="size-4" /> {c.email}
          </a>
          <a href={`tel:${c.phone}`} className="inline-flex h-10 items-center gap-2 rounded-xl px-4 font-semibold text-navy ring-1 ring-border hover:bg-white">
            <Phone className="size-4" /> {c.phone}
          </a>
        </div>
      </AdminPageTitle>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Reservations" value={c.bookings} icon={CalendarCheck} />
        <StatCard label="Total spent" value={formatPrice(c.totalSpent)} hint="Confirmed, ongoing and completed rentals" icon={Wallet} accent="bg-green-100 text-green-700" />
        <StatCard label="Distance driven" value={formatKm(distanceKm)} icon={Route} accent="bg-navy/10 text-navy" />
      </div>

      <SectionCard title="Rental history" icon={CalendarCheck} className="mt-6">
        <div className="-mx-6 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-y border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
              <tr>
                <th className="px-6 py-3">Reservation</th>
                <th className="px-6 py-3">Vehicle</th>
                <th className="px-6 py-3">Period</th>
                <th className="px-6 py-3 text-right">Distance</th>
                <th className="px-6 py-3 text-right">Total</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-surface/60">
                  <td className="px-6 py-3">
                    <Link href={`/admin/bookings/${b.id}`} className="font-mono font-semibold text-navy hover:text-brand">
                      {b.reference}
                    </Link>
                  </td>
                  <td className="px-6 py-3">
                    <Link href={`/admin/cars/${b.car.id}`} className="text-navy hover:text-brand">
                      {carTitle(b.car)}
                    </Link>
                  </td>
                  <td className="px-6 py-3 text-xs text-navy">
                    <p>{shortDateTime(b.pickupAt)}</p>
                    <p className="text-ink-muted">→ {shortDateTime(b.returnAt)}</p>
                  </td>
                  <td className="px-6 py-3 text-right text-navy tabular-nums">{formatKm(b.distanceKm)}</td>
                  <td className="px-6 py-3 text-right font-semibold text-navy tabular-nums">{formatPrice(b.totalPrice)}</td>
                  <td className="px-6 py-3">
                    <BookingStatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </>
  );
}
