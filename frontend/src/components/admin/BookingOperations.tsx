"use client";

import { useState } from "react";
import { Plus, ShieldAlert, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { deletePayment, getAdminCar, getBilling, getIncidents, pickupBooking, recordPayment, returnBooking } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/hooks/use-api";
import { formatPrice } from "@/lib/format";
import { useAdminSession } from "@/lib/admin/session";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminBooking, Incident, PaymentKind, PaymentMethod } from "@/types/admin";
import { cn } from "@/lib/utils";
import { formatInstant } from "./AdminBits";
import { ReportIncidentDialog, UpdateIncidentDialog } from "./IncidentDialogs";
import {
  errorMessage,
  Field,
  formatKm,
  IncidentStatusBadge,
  INCIDENT_TYPE_LABELS,
  inputClass,
  Modal,
  PAYMENT_KIND_LABELS,
  PAYMENT_METHOD_LABELS,
  PrimaryButton,
  SecondaryButton,
  SectionCard,
} from "./ui";

// ---------------------------------------------------------------- handover & return

/** Hand over (start mileage → contract) or take back (end mileage) the vehicle. */
export function MileageDialog({
  booking,
  mode,
  onClose,
  onDone,
}: {
  booking: AdminBooking;
  mode: "pickup" | "return";
  onClose: () => void;
  onDone: (booking: AdminBooking) => void;
}) {
  const car = useApi(`admin:car:${booking.car.id}`, (signal) => getAdminCar(booking.car.id, signal));
  const minimum = mode === "pickup" ? (car.data?.currentMileage ?? 0) : (booking.startMileage ?? 0);
  const [value, setValue] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const shown = value ?? (car.status === "success" ? String(minimum) : "");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const km = Number(shown);
    if (!shown.trim() || !Number.isInteger(km) || km < 0) {
      setError("Enter the odometer reading in whole kilometres");
      return;
    }
    if (km < minimum) {
      setError(`The reading cannot be below ${formatKm(minimum)}`);
      return;
    }
    setError(undefined);
    setBusy(true);
    try {
      const updated = mode === "pickup" ? await pickupBooking(booking.id, km) : await returnBooking(booking.id, km);
      toast.success(
        mode === "pickup"
          ? "Vehicle handed over — the rental contract has been generated."
          : `Vehicle returned — ${formatKm(updated.distanceKm)} driven.`,
      );
      onDone(updated);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setError(Object.values(err.fieldErrors)[0]);
      else toast.error(errorMessage(err, "Could not save."));
    } finally {
      setBusy(false);
    }
  };

  const km = Number(shown);
  const distance = mode === "return" && booking.startMileage !== null && km >= booking.startMileage ? km - booking.startMileage : null;

  return (
    <Modal title={mode === "pickup" ? "Hand over the vehicle" : "Record the return"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-ink-muted">
          {mode === "pickup"
            ? "Check the odometer with the customer. Confirming creates the rental contract and marks the car as on rental."
            : "Read the odometer when the customer brings the car back. The distance is added to the vehicle history."}
        </p>
        {mode === "return" && (
          <p className="rounded-xl bg-surface px-4 py-3 text-sm text-navy">
            Mileage at handover: <span className="font-semibold tabular-nums">{formatKm(booking.startMileage)}</span>
          </p>
        )}
        {car.status === "loading" && mode === "pickup" ? (
          <Skeleton className="h-11 rounded-xl" />
        ) : (
          <Field
            label={mode === "pickup" ? "Odometer at handover (km)" : "Odometer at return (km)"}
            error={error}
            hint={
              mode === "pickup" && car.status === "success"
                ? `Last recorded: ${formatKm(car.data.currentMileage)}`
                : distance !== null
                  ? `Distance driven: ${formatKm(distance)}`
                  : undefined
            }
          >
            {(id) => (
              <input
                id={id}
                inputMode="numeric"
                value={shown}
                onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
                aria-invalid={!!error}
                className={cn(inputClass, "tabular-nums")}
              />
            )}
          </Field>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            {mode === "pickup" ? "Confirm handover" : "Confirm return"}
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- billing

const KINDS = Object.keys(PAYMENT_KIND_LABELS) as PaymentKind[];
const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

function PaymentDialog({
  booking,
  suggested,
  onClose,
  onSaved,
}: {
  booking: AdminBooking;
  suggested: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState<PaymentKind>("RENTAL");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState(suggested > 0 ? suggested.toFixed(2) : "");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(",", "."));
    if (!amount.trim() || Number.isNaN(value) || value <= 0) {
      setErrors({ amount: "Enter a positive amount" });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await recordPayment(booking.id, { kind, method, amount: value, note: note.trim() || undefined });
      toast.success("Payment recorded.");
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else toast.error(errorMessage(err, "Could not record the payment."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Record a payment" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" error={errors.kind}>
            {(id) => (
              <select id={id} value={kind} onChange={(e) => setKind(e.target.value as PaymentKind)} className={inputClass}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {PAYMENT_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Method" error={errors.method}>
            {(id) => (
              <select
                id={id}
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={inputClass}
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
        <Field
          label="Amount"
          error={errors.amount}
          hint={kind === "DEPOSIT" || kind === "DEPOSIT_REFUND" ? "Deposits are tracked apart from the invoice." : undefined}
        >
          {(id) => (
            <input
              id={id}
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={!!errors.amount}
              className={cn(inputClass, "tabular-nums")}
            />
          )}
        </Field>
        <Field label="Note" error={errors.note}>
          {(id) => (
            <input id={id} value={note} maxLength={255} onChange={(e) => setNote(e.target.value)} className={inputClass} />
          )}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            Record payment
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

export function BillingSection({ booking, version }: { booking: AdminBooking; version: number }) {
  const [reload, setReload] = useState(0);
  const billing = useApi(`admin:billing:${booking.id}:${version}:${reload}`, (signal) => getBilling(booking.id, signal));
  const [adding, setAdding] = useState(false);
  const session = useAdminSession();
  const isAdmin = session?.user.role === "ADMIN";

  const remove = async (paymentId: number) => {
    if (!window.confirm("Delete this payment? Use this only to correct a mistake.")) return;
    try {
      await deletePayment(paymentId);
      toast.success("Payment deleted.");
      setReload((n) => n + 1);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the payment."));
    }
  };

  const canPay = booking.status !== "CANCELLED";

  return (
    <SectionCard
      title="Payments & invoice"
      icon={Wallet}
      action={
        canPay && (
          <SecondaryButton type="button" onClick={() => setAdding(true)} className="h-9">
            <Plus className="size-4" /> Record payment
          </SecondaryButton>
        )
      }
    >
      {billing.status === "loading" && <Skeleton className="h-40 rounded-xl" />}
      {billing.status === "error" && <p className="text-sm text-destructive">{billing.error.message}</p>}
      {billing.status === "success" && (
        <>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Invoice", billing.data.invoiceNumber],
              ["Rental", formatPrice(billing.data.rentalTotal)],
              ["Extra charges", formatPrice(billing.data.extraCharges)],
              ["Total due", formatPrice(billing.data.totalDue)],
              ["Paid", formatPrice(billing.data.paid)],
              ["Deposit held", formatPrice(billing.data.depositHeld)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-surface px-4 py-3">
                <dt className="text-xs font-semibold text-ink-muted">{label}</dt>
                <dd className="font-semibold text-navy tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p
            className={cn(
              "mt-3 rounded-xl px-4 py-3 text-sm font-semibold",
              billing.data.balance > 0 ? "bg-amber-50 text-amber-800" : "bg-green-50 text-green-800",
            )}
          >
            {billing.data.balance > 0
              ? `Balance to collect: ${formatPrice(billing.data.balance)}`
              : billing.data.balance < 0
                ? `Overpaid by ${formatPrice(-billing.data.balance)}`
                : "Fully paid"}
          </p>

          {billing.data.payments.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="text-xs font-bold tracking-wide text-ink-muted uppercase">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Method</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Recorded by</th>
                    {isAdmin && <th className="py-2" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {billing.data.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 text-xs text-navy">{formatInstant(p.paidAt)}</td>
                      <td className="py-2.5 pr-4 text-navy">
                        {PAYMENT_KIND_LABELS[p.kind]}
                        {p.note && <p className="text-xs text-ink-muted">{p.note}</p>}
                      </td>
                      <td className="py-2.5 pr-4 text-navy">{PAYMENT_METHOD_LABELS[p.method]}</td>
                      <td className="py-2.5 pr-4 text-right font-semibold text-navy tabular-nums">
                        {p.kind === "DEPOSIT_REFUND" ? "−" : ""}
                        {formatPrice(p.amount)}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-navy">{p.recordedBy.fullName}</td>
                      {isAdmin && (
                        <td className="py-2.5 text-right">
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
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {adding && (
            <PaymentDialog
              booking={booking}
              suggested={Math.max(0, billing.data.balance)}
              onClose={() => setAdding(false)}
              onSaved={() => {
                setAdding(false);
                setReload((n) => n + 1);
              }}
            />
          )}
        </>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------- incidents

export function BookingIncidents({
  booking,
  carTitle,
  onChanged,
}: {
  booking: AdminBooking;
  carTitle: string;
  onChanged: () => void;
}) {
  const [reload, setReload] = useState(0);
  const incidents = useApi(`admin:booking-incidents:${booking.id}:${reload}`, (signal) =>
    getIncidents({ carId: booking.car.id, size: 100 }, signal),
  );
  const [reporting, setReporting] = useState(false);
  const [editing, setEditing] = useState<Incident | null>(null);
  const done = () => {
    setReporting(false);
    setEditing(null);
    setReload((n) => n + 1);
    onChanged();
  };
  const items = incidents.data?.content.filter((i) => i.bookingId === booking.id) ?? [];

  return (
    <SectionCard
      title="Incidents & claims"
      icon={ShieldAlert}
      action={
        booking.status !== "PENDING" &&
        booking.status !== "CANCELLED" && (
          <SecondaryButton type="button" onClick={() => setReporting(true)} className="h-9">
            <Plus className="size-4" /> Report incident
          </SecondaryButton>
        )
      }
    >
      {incidents.status === "loading" && <Skeleton className="h-20 rounded-xl" />}
      {incidents.status === "error" && <p className="text-sm text-destructive">{incidents.error.message}</p>}
      {incidents.status === "success" && items.length === 0 && (
        <p className="text-sm text-ink-muted">No incident reported for this rental.</p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-border">
          {items.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => setEditing(i)}
                className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 py-3 text-left hover:bg-surface/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">{i.title}</p>
                  <p className="text-xs text-ink-muted">
                    {INCIDENT_TYPE_LABELS[i.type]} · reported by {i.reportedBy.fullName} · {formatInstant(i.reportedAt)}
                  </p>
                </div>
                {i.cost !== null && (
                  <span className="text-sm font-semibold text-navy tabular-nums">
                    {formatPrice(i.cost)}
                    {i.chargedToCustomer && <span className="ml-1 text-xs font-normal text-ink-muted">(charged)</span>}
                  </span>
                )}
                <IncidentStatusBadge status={i.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {reporting && (
        <ReportIncidentDialog
          car={{ id: booking.car.id, title: carTitle }}
          bookingId={booking.id}
          onClose={() => setReporting(false)}
          onCreated={done}
        />
      )}
      {editing && <UpdateIncidentDialog incident={editing} onClose={() => setEditing(null)} onUpdated={done} />}
    </SectionCard>
  );
}
