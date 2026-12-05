"use client";

import Link from "next/link";
import { use, useState } from "react";
import { ArrowLeft, CalendarClock, Gauge, Pencil, Plus, Route, ShieldAlert, Wallet, Wrench } from "lucide-react";
import { getCarHistory } from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { carTitle, formatPrice } from "@/lib/format";
import { CarImage } from "@/components/shared/CarImage";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { Incident } from "@/types/admin";
import { AdminPageTitle, BookingStatusBadge, formatInstant, shortDateTime, StatCard } from "./AdminBits";
import { ReportIncidentDialog, UpdateIncidentDialog } from "./IncidentDialogs";
import { MaintenanceDialog } from "./MaintenanceDialogs";
import {
  formatDate,
  formatKm,
  IncidentStatusBadge,
  INCIDENT_TYPE_LABELS,
  MaintenanceStatusBadge,
  MAINTENANCE_TYPE_LABELS,
  OperationalBadge,
  SecondaryButton,
  SectionCard,
} from "./ui";

export function AdminCarHistory({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [reload, setReload] = useState(0);
  const result = useApi(`admin:car-history:${id}:${reload}`, (signal) => getCarHistory(id, signal));
  const [dialog, setDialog] = useState<"incident" | "maintenance" | null>(null);
  const [editing, setEditing] = useState<Incident | null>(null);
  const refresh = () => {
    setDialog(null);
    setEditing(null);
    setReload((n) => n + 1);
  };

  if (result.status === "loading") return <Skeleton className="h-[560px] rounded-3xl" aria-busy="true" />;
  if (result.status === "error") {
    const notFound = result.error.status === 404 || result.error.status === 400;
    return (
      <ErrorState
        title={notFound ? "Vehicle not found" : undefined}
        message={notFound ? "This vehicle does not exist." : result.error.message}
        onRetry={notFound ? undefined : result.retry}
      />
    );
  }

  const h = result.data;
  const car = h.car;
  const title = carTitle(car);

  return (
    <>
      <Link
        href="/admin/cars"
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-navy"
      >
        <ArrowLeft className="size-4" /> All cars
      </Link>
      <AdminPageTitle
        title={title}
        subtitle={[car.plateNumber, car.trimLevel, String(car.year), car.category.name].filter(Boolean).join(" · ")}
      >
        <div className="flex flex-wrap items-center gap-2">
          <OperationalBadge status={car.operationalStatus} />
          <Link
            href={`/admin/cars/${car.id}/edit`}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-navy ring-1 ring-border hover:bg-white"
          >
            <Pencil className="size-4" /> Edit &amp; photos
          </Link>
        </div>
      </AdminPageTitle>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-surface lg:aspect-auto">
          <CarImage src={car.mainImageUrl} alt={title} sizes="(min-width: 1024px) 320px, 100vw" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Odometer" value={formatKm(car.currentMileage)} icon={Gauge} />
          <StatCard
            label="Rentals"
            value={h.rentals}
            hint="Handed over to customers"
            icon={CalendarClock}
            accent="bg-sky-100 text-sky-700"
          />
          <StatCard
            label="Distance driven by customers"
            value={formatKm(h.distanceKm)}
            icon={Route}
            accent="bg-navy/10 text-navy"
          />
          <StatCard
            label="Revenue"
            value={formatPrice(h.revenue)}
            hint={`Next service: ${formatDate(car.nextServiceDate)}${car.nextServiceMileage !== null ? ` or ${formatKm(car.nextServiceMileage)}` : ""}`}
            icon={Wallet}
            accent="bg-green-100 text-green-700"
          />
        </div>
      </div>

      <SectionCard title="Rental history" icon={CalendarClock} className="mt-6">
        {h.bookings.length === 0 ? (
          <p className="text-sm text-ink-muted">This vehicle has not been booked yet.</p>
        ) : (
          <div className="-mx-6 overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-y border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
                <tr>
                  <th className="px-6 py-3">Reservation</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Period</th>
                  <th className="px-6 py-3 text-right">Start km</th>
                  <th className="px-6 py-3 text-right">End km</th>
                  <th className="px-6 py-3 text-right">Distance</th>
                  <th className="px-6 py-3 text-right">Total</th>
                  <th className="px-6 py-3">Handled by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {h.bookings.map((r) => (
                  <tr key={r.bookingId} className="hover:bg-surface/60">
                    <td className="px-6 py-3">
                      <Link
                        href={`/admin/bookings/${r.bookingId}`}
                        className="font-mono font-semibold text-navy hover:text-brand"
                      >
                        {r.reference}
                      </Link>
                      <div className="mt-1">
                        <BookingStatusBadge status={r.status} />
                      </div>
                    </td>
                    <td className="px-6 py-3">
                      <Link
                        href={`/admin/customers/detail?email=${encodeURIComponent(r.customerEmail)}`}
                        className="font-semibold text-navy hover:text-brand"
                      >
                        {r.customerName}
                      </Link>
                      <p className="text-xs text-ink-muted">{r.customerEmail}</p>
                    </td>
                    <td className="px-6 py-3 text-xs text-navy">
                      <p>{r.actualPickupAt ? `Out ${formatInstant(r.actualPickupAt)}` : shortDateTime(r.pickupAt)}</p>
                      <p className="text-ink-muted">
                        →{" "}
                        {r.actualReturnAt
                          ? `back ${formatInstant(r.actualReturnAt)}`
                          : shortDateTime(r.returnAt)}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-right text-navy tabular-nums">{formatKm(r.startMileage)}</td>
                    <td className="px-6 py-3 text-right text-navy tabular-nums">{formatKm(r.endMileage)}</td>
                    <td className="px-6 py-3 text-right font-semibold text-navy tabular-nums">{formatKm(r.distanceKm)}</td>
                    <td className="px-6 py-3 text-right text-navy tabular-nums">{formatPrice(r.totalPrice)}</td>
                    <td className="px-6 py-3 text-xs text-navy">{r.handledBy?.fullName ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <SectionCard
          title="Maintenance"
          icon={Wrench}
          action={
            <SecondaryButton type="button" className="h-9" onClick={() => setDialog("maintenance")}>
              <Plus className="size-4" /> Schedule
            </SecondaryButton>
          }
        >
          {h.maintenance.length === 0 ? (
            <p className="text-sm text-ink-muted">No maintenance recorded.</p>
          ) : (
            <ul className="divide-y divide-border">
              {h.maintenance.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-navy">
                      {MAINTENANCE_TYPE_LABELS[m.type]} · <span className="font-normal">{m.description}</span>
                    </p>
                    <p className="text-xs text-ink-muted">
                      {m.completedDate ? `Done ${formatDate(m.completedDate)}` : `Planned ${formatDate(m.scheduledDate)}`}
                      {m.mileage !== null && ` · ${formatKm(m.mileage)}`}
                      {m.garage && ` · ${m.garage}`}
                    </p>
                  </div>
                  {m.cost !== null && <span className="text-sm font-semibold text-navy tabular-nums">{formatPrice(m.cost)}</span>}
                  <MaintenanceStatusBadge status={m.status} />
                </li>
              ))}
            </ul>
          )}
          <Link href={`/admin/maintenance?carId=${car.id}`} className="mt-3 inline-block text-sm font-semibold text-brand hover:underline">
            Manage maintenance →
          </Link>
        </SectionCard>

        <SectionCard
          title="Incidents & claims"
          icon={ShieldAlert}
          action={
            <SecondaryButton type="button" className="h-9" onClick={() => setDialog("incident")}>
              <Plus className="size-4" /> Report
            </SecondaryButton>
          }
        >
          {h.incidents.length === 0 ? (
            <p className="text-sm text-ink-muted">No incident recorded.</p>
          ) : (
            <ul className="divide-y divide-border">
              {h.incidents.map((i) => (
                <li key={i.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(i)}
                    className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 py-3 text-left hover:bg-surface/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy">{i.title}</p>
                      <p className="text-xs text-ink-muted">
                        {INCIDENT_TYPE_LABELS[i.type]} · {formatDate(i.reportedAt)}
                        {i.bookingReference && ` · ${i.bookingReference}`}
                      </p>
                    </div>
                    {i.cost !== null && <span className="text-sm font-semibold text-navy tabular-nums">{formatPrice(i.cost)}</span>}
                    <IncidentStatusBadge status={i.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      {dialog === "incident" && (
        <ReportIncidentDialog car={{ id: car.id, title }} onClose={() => setDialog(null)} onCreated={refresh} />
      )}
      {dialog === "maintenance" && (
        <MaintenanceDialog car={{ id: car.id, title }} onClose={() => setDialog(null)} onSaved={refresh} />
      )}
      {editing && <UpdateIncidentDialog incident={editing} onClose={() => setEditing(null)} onUpdated={refresh} />}
    </>
  );
}
