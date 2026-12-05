"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Ban, CheckCircle2, Play, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deletePayment,
  downloadContract,
  getAdminCars,
  getContracts,
  getIncidents,
  getMaintenance,
  getPayments,
  updateMaintenance,
} from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { carTitle, formatPrice } from "@/lib/format";
import { useAdminSession } from "@/lib/admin/session";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/cars/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { Incident, IncidentStatus, Maintenance, MaintenanceStatus, PaymentKind } from "@/types/admin";
import type { PageResponse } from "@/types/car";
import type { ApiState } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import { AdminPageTitle, formatInstant } from "./AdminBits";
import { ReportIncidentDialog, UpdateIncidentDialog } from "./IncidentDialogs";
import { CompleteMaintenanceDialog, MaintenanceDialog } from "./MaintenanceDialogs";
import {
  DownloadButton,
  errorMessage,
  formatDate,
  formatKm,
  IncidentStatusBadge,
  INCIDENT_STATUS_LABELS,
  INCIDENT_TYPE_LABELS,
  inputClass,
  MaintenanceStatusBadge,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_TYPE_LABELS,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PrimaryButton,
} from "./ui";
import { useUrlFilters } from "./useUrlFilters";

const PAGE_SIZE = 20;

// ---------------------------------------------------------------- shared bits

function Tabs<T extends string>({
  value,
  options,
  labels,
  onChange,
}: {
  value: T | undefined;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (v: T | undefined) => void;
}) {
  const tabs: { v?: T; label: string }[] = [{ label: "All" }, ...options.map((o) => ({ v: o, label: labels[o] }))];
  return (
    <div className="flex flex-wrap gap-2" aria-label="Filter">
      {tabs.map((t) => (
        <button
          key={t.label}
          type="button"
          aria-pressed={t.v === value}
          onClick={() => onChange(t.v)}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
            t.v === value ? "bg-navy text-white" : "bg-white text-navy ring-1 ring-border hover:ring-navy/30",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full lg:w-80">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-muted" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={80}
        className="h-11 w-full rounded-xl border border-input bg-white pr-4 pl-10 text-sm text-navy outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
      />
    </div>
  );
}

/** Loading / error / table / pagination around a paged result. */
function PagedTable<T>({
  result,
  page,
  onPage,
  head,
  empty,
  noun,
  minWidth = 960,
  children,
}: {
  result: ApiState<PageResponse<T>>;
  page: number;
  onPage: (p: number) => void;
  head: React.ReactNode;
  empty: string;
  noun: string;
  minWidth?: number;
  children: (rows: T[]) => React.ReactNode;
}) {
  if (result.status === "loading") return <Skeleton className="h-96 rounded-2xl" />;
  if (result.status === "error") return <ErrorState message={result.error.message} onRetry={result.retry} />;
  const data = result.data;
  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-card">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead className="border-b border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
            {head}
          </thead>
          <tbody className="divide-y divide-border">
            {data.content.length === 0 ? (
              <tr>
                <td colSpan={20} className="px-5 py-14 text-center text-ink-muted">
                  {empty}
                </td>
              </tr>
            ) : (
              children(data.content)
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
        <p className="text-sm text-ink-muted">
          {data.totalElements} {noun}
          {data.totalElements === 1 ? "" : "s"}
        </p>
        <Pagination page={page} totalPages={data.totalPages} onPageChange={onPage} />
      </div>
    </>
  );
}

const th = "px-5 py-3";
const td = "px-5 py-3.5";

/** Cars for the "choose a vehicle" selects. */
function useCarOptions(enabled: boolean) {
  const cars = useApi(`admin:car-options:${enabled}`, (signal) =>
    enabled ? getAdminCars({ size: 100 }, signal) : Promise.resolve(null),
  );
  return (
    cars.data?.content.map((c) => ({
      id: c.id,
      title: `${carTitle(c)}${c.plateNumber ? ` (${c.plateNumber})` : ""}`,
    })) ?? []
  );
}

// ---------------------------------------------------------------- contracts

export function AdminContracts() {
  const { search, page, searchInput, setSearchInput, update } = useUrlFilters("none", [] as const);
  const result = useApi(`admin:contracts:${search}:${page}`, (signal) =>
    getContracts({ search, page, size: PAGE_SIZE }, signal),
  );

  return (
    <>
      <AdminPageTitle
        title="Contracts"
        subtitle="Generated automatically when a vehicle is handed over to the customer."
      />
      <div className="mb-5 flex justify-end">
        <SearchBox value={searchInput} onChange={setSearchInput} placeholder="Contract, reservation, customer…" />
      </div>
      <PagedTable
        result={result}
        page={page}
        onPage={(p) => update({ page: p })}
        empty="No contract yet. Contracts appear when a vehicle is handed over."
        noun="contract"
        head={
          <tr>
            <th className={th}>Contract</th>
            <th className={th}>Reservation</th>
            <th className={th}>Customer</th>
            <th className={th}>Vehicle</th>
            <th className={cn(th, "text-right")}>Start km</th>
            <th className={th}>Issued</th>
            <th className={cn(th, "text-right")}>PDF</th>
          </tr>
        }
      >
        {(rows) =>
          rows.map((c) => (
            <tr key={c.id} className="hover:bg-surface/60">
              <td className={cn(td, "font-mono font-semibold text-navy")}>{c.contractNumber}</td>
              <td className={td}>
                <Link href={`/admin/bookings/${c.bookingId}`} className="font-mono text-navy hover:text-brand">
                  {c.bookingReference}
                </Link>
              </td>
              <td className={cn(td, "text-navy")}>{c.customerName}</td>
              <td className={td}>
                <Link href={`/admin/cars/${c.car.id}`} className="text-navy hover:text-brand">
                  {c.car.title}
                </Link>
                {c.car.plateNumber && <p className="font-mono text-xs text-ink-muted">{c.car.plateNumber}</p>}
              </td>
              <td className={cn(td, "text-right text-navy tabular-nums")}>{formatKm(c.startMileage)}</td>
              <td className={cn(td, "text-xs text-navy")}>
                <p>{formatInstant(c.issuedAt)}</p>
                <p className="text-ink-muted">by {c.issuedBy.fullName}</p>
              </td>
              <td className={cn(td, "text-right")}>
                <DownloadButton onDownload={() => downloadContract(c.bookingId)} className="h-9">
                  PDF
                </DownloadButton>
              </td>
            </tr>
          ))
        }
      </PagedTable>
    </>
  );
}

// ---------------------------------------------------------------- payments

const KINDS = Object.keys(PAYMENT_KIND_LABELS) as PaymentKind[];

export function AdminPayments() {
  const { filter: kind, page, update } = useUrlFilters("kind", KINDS);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reload, setReload] = useState(0);
  const session = useAdminSession();
  const isAdmin = session?.user.role === "ADMIN";
  const result = useApi(`admin:payments:${kind ?? ""}:${from}:${to}:${page}:${reload}`, (signal) =>
    getPayments({ kind, from: from || undefined, to: to || undefined, page, size: PAGE_SIZE }, signal),
  );

  const remove = async (id: number) => {
    if (!window.confirm("Delete this payment? Use this only to correct a mistake.")) return;
    try {
      await deletePayment(id);
      toast.success("Payment deleted.");
      setReload((n) => n + 1);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the payment."));
    }
  };

  const total = result.data?.content.reduce((s, p) => s + (p.kind === "DEPOSIT_REFUND" ? -p.amount : p.amount), 0);

  return (
    <>
      <AdminPageTitle
        title="Payments"
        subtitle="Every payment recorded on a reservation. Invoices are downloaded from the reservation page."
      />
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <Tabs value={kind} options={KINDS} labels={PAYMENT_KIND_LABELS} onChange={(v) => update({ filter: v, page: 0 })} />
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-ink-muted">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                update({ page: 0 });
              }}
              className={cn(inputClass, "mt-1 w-44")}
            />
          </label>
          <label className="text-xs font-semibold text-ink-muted">
            To
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                update({ page: 0 });
              }}
              className={cn(inputClass, "mt-1 w-44")}
            />
          </label>
        </div>
      </div>
      {total !== undefined && result.data && result.data.totalPages <= 1 && result.data.totalElements > 0 && (
        <p className="mb-3 text-sm text-ink-muted">
          Net total of the listed payments: <span className="font-semibold text-navy tabular-nums">{formatPrice(total)}</span>
        </p>
      )}
      <PagedTable
        result={result}
        page={page}
        onPage={(p) => update({ page: p })}
        empty="No payment matches these filters."
        noun="payment"
        head={
          <tr>
            <th className={th}>Date</th>
            <th className={th}>Reservation</th>
            <th className={th}>Customer</th>
            <th className={th}>Type</th>
            <th className={th}>Method</th>
            <th className={cn(th, "text-right")}>Amount</th>
            <th className={th}>Recorded by</th>
            {isAdmin && <th className={th} />}
          </tr>
        }
      >
        {(rows) =>
          rows.map((p) => (
            <tr key={p.id} className="hover:bg-surface/60">
              <td className={cn(td, "text-xs text-navy")}>{formatInstant(p.paidAt)}</td>
              <td className={td}>
                <Link href={`/admin/bookings/${p.bookingId}`} className="font-mono text-navy hover:text-brand">
                  {p.bookingReference}
                </Link>
              </td>
              <td className={cn(td, "text-navy")}>{p.customerName}</td>
              <td className={cn(td, "text-navy")}>
                {PAYMENT_KIND_LABELS[p.kind]}
                {p.note && <p className="text-xs text-ink-muted">{p.note}</p>}
              </td>
              <td className={cn(td, "text-navy")}>{PAYMENT_METHOD_LABELS[p.method]}</td>
              <td className={cn(td, "text-right font-semibold text-navy tabular-nums")}>
                {p.kind === "DEPOSIT_REFUND" ? "−" : ""}
                {formatPrice(p.amount)}
              </td>
              <td className={cn(td, "text-xs text-navy")}>{p.recordedBy.fullName}</td>
              {isAdmin && (
                <td className={cn(td, "text-right")}>
                  <button
                    type="button"
                    onClick={() => remove(p.id)}
                    className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700"
                    aria-label="Delete payment"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </td>
              )}
            </tr>
          ))
        }
      </PagedTable>
    </>
  );
}

// ---------------------------------------------------------------- incidents

const INCIDENT_STATUSES = Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[];

export function AdminIncidents() {
  const { filter: status, page, update } = useUrlFilters("status", INCIDENT_STATUSES);
  const [reload, setReload] = useState(0);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Incident | null>(null);
  const cars = useCarOptions(creating);
  const result = useApi(`admin:incidents:${status ?? ""}:${page}:${reload}`, (signal) =>
    getIncidents({ status, page, size: PAGE_SIZE }, signal),
  );
  const done = () => {
    setCreating(false);
    setEditing(null);
    setReload((n) => n + 1);
  };

  return (
    <>
      <AdminPageTitle title="Incidents & claims" subtitle="Damage, accidents, breakdowns and customer complaints.">
        <PrimaryButton type="button" onClick={() => setCreating(true)}>
          <Plus className="size-4" /> Report incident
        </PrimaryButton>
      </AdminPageTitle>
      <div className="mb-5">
        <Tabs
          value={status}
          options={INCIDENT_STATUSES}
          labels={INCIDENT_STATUS_LABELS}
          onChange={(v) => update({ filter: v, page: 0 })}
        />
      </div>
      <PagedTable
        result={result}
        page={page}
        onPage={(p) => update({ page: p })}
        empty="No incident."
        noun="incident"
        head={
          <tr>
            <th className={th}>Incident</th>
            <th className={th}>Vehicle</th>
            <th className={th}>Reservation</th>
            <th className={cn(th, "text-right")}>Cost</th>
            <th className={th}>Reported</th>
            <th className={th}>Status</th>
          </tr>
        }
      >
        {(rows) =>
          rows.map((i) => (
            <tr key={i.id} className="cursor-pointer hover:bg-surface/60" onClick={() => setEditing(i)}>
              <td className={td}>
                <button type="button" className="text-left font-semibold text-navy hover:text-brand">
                  {i.title}
                </button>
                <p className="text-xs text-ink-muted">{INCIDENT_TYPE_LABELS[i.type]}</p>
              </td>
              <td className={td}>
                <Link
                  href={`/admin/cars/${i.car.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-navy hover:text-brand"
                >
                  {i.car.title}
                </Link>
              </td>
              <td className={td}>
                {i.bookingId ? (
                  <Link
                    href={`/admin/bookings/${i.bookingId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-mono text-navy hover:text-brand"
                  >
                    {i.bookingReference}
                  </Link>
                ) : (
                  <span className="text-ink-muted">—</span>
                )}
              </td>
              <td className={cn(td, "text-right text-navy tabular-nums")}>
                {i.cost !== null ? formatPrice(i.cost) : "—"}
                {i.chargedToCustomer && <p className="text-xs text-ink-muted">charged to customer</p>}
              </td>
              <td className={cn(td, "text-xs text-navy")}>
                <p>{formatInstant(i.reportedAt)}</p>
                <p className="text-ink-muted">by {i.reportedBy.fullName}</p>
              </td>
              <td className={td}>
                <IncidentStatusBadge status={i.status} />
                {i.resolvedBy && <p className="mt-1 text-xs text-ink-muted">by {i.resolvedBy.fullName}</p>}
              </td>
            </tr>
          ))
        }
      </PagedTable>
      {creating && <ReportIncidentDialog cars={cars} onClose={() => setCreating(false)} onCreated={done} />}
      {editing && <UpdateIncidentDialog incident={editing} onClose={() => setEditing(null)} onUpdated={done} />}
    </>
  );
}

// ---------------------------------------------------------------- maintenance

const MAINTENANCE_STATUSES = Object.keys(MAINTENANCE_STATUS_LABELS) as MaintenanceStatus[];

export function AdminMaintenance() {
  const { filter: status, page, update } = useUrlFilters("status", MAINTENANCE_STATUSES);
  const params = useSearchParams();
  const carId = Number(params.get("carId")) || undefined;
  const [reload, setReload] = useState(0);
  const [creating, setCreating] = useState(false);
  const [completing, setCompleting] = useState<Maintenance | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const cars = useCarOptions(creating);
  const result = useApi(`admin:maintenance:${status ?? ""}:${carId ?? ""}:${page}:${reload}`, (signal) =>
    getMaintenance({ status, carId, page, size: PAGE_SIZE }, signal),
  );
  const done = () => {
    setCreating(false);
    setCompleting(null);
    setReload((n) => n + 1);
  };

  const setStatus = async (m: Maintenance, next: MaintenanceStatus, message: string) => {
    if (next === "CANCELLED" && !window.confirm("Cancel this maintenance operation?")) return;
    setBusyId(m.id);
    try {
      await updateMaintenance(m.id, { status: next });
      toast.success(message);
      done();
    } catch (err) {
      toast.error(errorMessage(err, "Could not update the maintenance."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <AdminPageTitle
        title="Maintenance"
        subtitle="Servicing, repairs and inspections. A car in maintenance cannot be booked."
      >
        <PrimaryButton type="button" onClick={() => setCreating(true)}>
          <Plus className="size-4" /> Schedule
        </PrimaryButton>
      </AdminPageTitle>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          value={status}
          options={MAINTENANCE_STATUSES}
          labels={MAINTENANCE_STATUS_LABELS}
          onChange={(v) => update({ filter: v, page: 0 })}
        />
        {carId && (
          <Link href="/admin/maintenance" className="text-sm font-semibold text-brand hover:underline">
            Showing one vehicle — show all
          </Link>
        )}
      </div>
      <PagedTable
        result={result}
        page={page}
        onPage={(p) => update({ page: p })}
        empty="No maintenance operation."
        noun="operation"
        minWidth={1040}
        head={
          <tr>
            <th className={th}>Operation</th>
            <th className={th}>Vehicle</th>
            <th className={th}>Date</th>
            <th className={cn(th, "text-right")}>Mileage</th>
            <th className={cn(th, "text-right")}>Cost</th>
            <th className={th}>Status</th>
            <th className={cn(th, "text-right")}>Actions</th>
          </tr>
        }
      >
        {(rows) =>
          rows.map((m) => {
            const busy = busyId === m.id;
            const open = m.status === "SCHEDULED" || m.status === "IN_PROGRESS";
            return (
              <tr key={m.id} className="hover:bg-surface/60">
                <td className={td}>
                  <p className="font-semibold text-navy">{MAINTENANCE_TYPE_LABELS[m.type]}</p>
                  <p className="text-xs text-ink-muted">
                    {m.description}
                    {m.garage && ` · ${m.garage}`}
                  </p>
                </td>
                <td className={td}>
                  <Link href={`/admin/cars/${m.car.id}`} className="text-navy hover:text-brand">
                    {m.car.title}
                  </Link>
                  {m.car.plateNumber && <p className="font-mono text-xs text-ink-muted">{m.car.plateNumber}</p>}
                </td>
                <td className={cn(td, "text-xs text-navy")}>
                  {m.completedDate ? (
                    <>
                      <p>Done {formatDate(m.completedDate)}</p>
                      <p className="text-ink-muted">planned {formatDate(m.scheduledDate)}</p>
                    </>
                  ) : (
                    <p>Planned {formatDate(m.scheduledDate)}</p>
                  )}
                  <p className="text-ink-muted">by {m.createdBy.fullName}</p>
                </td>
                <td className={cn(td, "text-right text-navy tabular-nums")}>{formatKm(m.mileage)}</td>
                <td className={cn(td, "text-right text-navy tabular-nums")}>{m.cost !== null ? formatPrice(m.cost) : "—"}</td>
                <td className={td}>
                  <MaintenanceStatusBadge status={m.status} />
                </td>
                <td className={td}>
                  {open && (
                    <div className="flex justify-end gap-1">
                      {m.status === "SCHEDULED" && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setStatus(m, "IN_PROGRESS", "Maintenance started — the car is now unavailable.")}
                          title="Start (car goes to maintenance)"
                          aria-label="Start"
                          className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-amber-50 hover:text-amber-700 disabled:opacity-50"
                        >
                          <Play className="size-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setCompleting(m)}
                        title="Complete"
                        aria-label="Complete"
                        className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-green-50 hover:text-green-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="size-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setStatus(m, "CANCELLED", "Maintenance cancelled.")}
                        title="Cancel"
                        aria-label="Cancel"
                        className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                      >
                        <Ban className="size-4" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })
        }
      </PagedTable>
      {creating && <MaintenanceDialog cars={cars} onClose={() => setCreating(false)} onSaved={done} />}
      {completing && (
        <CompleteMaintenanceDialog record={completing} onClose={() => setCompleting(null)} onSaved={done} />
      )}
    </>
  );
}
