"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createMaintenance, updateMaintenance } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import type { Maintenance, MaintenanceType } from "@/types/admin";
import {
  errorMessage,
  Field,
  formatKm,
  inputClass,
  MAINTENANCE_TYPE_LABELS,
  Modal,
  PrimaryButton,
  SecondaryButton,
  todayIso,
} from "./ui";

const TYPES = Object.keys(MAINTENANCE_TYPE_LABELS) as MaintenanceType[];

const parse = (v: string) => (v.trim() === "" ? null : Number(v.trim().replace(",", ".")));
const bad = (n: number | null, integer = false) => n !== null && (Number.isNaN(n) || n < 0 || (integer && !Number.isInteger(n)));

function apiErrors(err: unknown, set: (e: Record<string, string>) => void, fallback: string) {
  if (err instanceof ApiError && Object.keys(err.fieldErrors).length) set(err.fieldErrors);
  else toast.error(errorMessage(err, fallback));
}

/** Schedule a maintenance operation. */
export function MaintenanceDialog({
  car,
  cars,
  onClose,
  onSaved,
}: {
  car?: { id: number; title: string };
  cars?: { id: number; title: string }[];
  onClose: () => void;
  onSaved: (m: Maintenance) => void;
}) {
  const [carId, setCarId] = useState(car ? String(car.id) : "");
  const [type, setType] = useState<MaintenanceType>("SERVICE");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayIso());
  const [garage, setGarage] = useState("");
  const [cost, setCost] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parse(cost);
    const local: Record<string, string> = {};
    if (!carId) local.carId = "Choose a car";
    if (!description.trim()) local.description = "Description is required";
    if (!date) local.scheduledDate = "Date is required";
    if (bad(amount)) local.cost = "Enter a valid amount";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const saved = await createMaintenance({
        carId: Number(carId),
        type,
        description: description.trim(),
        scheduledDate: date,
        garage: garage.trim() || undefined,
        cost: amount,
      });
      toast.success("Maintenance scheduled.");
      onSaved(saved);
    } catch (err) {
      apiErrors(err, setErrors, "Could not schedule the maintenance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Schedule maintenance" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {car ? (
          <p className="rounded-xl bg-surface px-4 py-3 text-sm text-navy">
            Vehicle: <span className="font-semibold">{car.title}</span>
          </p>
        ) : (
          <Field label="Vehicle" error={errors.carId}>
            {(id) => (
              <select id={id} value={carId} onChange={(e) => setCarId(e.target.value)} className={inputClass}>
                <option value="">Choose a car…</option>
                {cars?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type" error={errors.type}>
            {(id) => (
              <select id={id} value={type} onChange={(e) => setType(e.target.value as MaintenanceType)} className={inputClass}>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {MAINTENANCE_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Planned date" error={errors.scheduledDate}>
            {(id) => <input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />}
          </Field>
        </div>
        <Field label="Description" error={errors.description}>
          {(id) => (
            <input
              id={id}
              maxLength={255}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Oil change + filters"
              aria-invalid={!!errors.description}
              className={inputClass}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Garage" error={errors.garage}>
            {(id) => <input id={id} maxLength={120} value={garage} onChange={(e) => setGarage(e.target.value)} className={inputClass} />}
          </Field>
          <Field label="Estimated cost" error={errors.cost}>
            {(id) => (
              <input id={id} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} className={inputClass} />
            )}
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            Schedule
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/** Close a maintenance operation: date, mileage, final cost, and optionally plan the next service. */
export function CompleteMaintenanceDialog({
  record,
  currentMileage,
  onClose,
  onSaved,
}: {
  record: Maintenance;
  currentMileage?: number;
  onClose: () => void;
  onSaved: (m: Maintenance) => void;
}) {
  const [date, setDate] = useState(todayIso());
  const [mileage, setMileage] = useState(currentMileage !== undefined ? String(currentMileage) : "");
  const [cost, setCost] = useState(record.cost === null ? "" : String(record.cost));
  const [nextDate, setNextDate] = useState("");
  const [nextMileage, setNextMileage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const km = parse(mileage);
    const amount = parse(cost);
    const nextKm = parse(nextMileage);
    const local: Record<string, string> = {};
    if (!date) local.completedDate = "Date is required";
    if (bad(km, true)) local.mileage = "Whole kilometres";
    if (bad(amount)) local.cost = "Enter a valid amount";
    if (bad(nextKm, true)) local.nextServiceMileage = "Whole kilometres";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const saved = await updateMaintenance(record.id, {
        status: "DONE",
        completedDate: date,
        mileage: km ?? undefined,
        cost: amount ?? undefined,
        nextServiceDate: nextDate || undefined,
        nextServiceMileage: nextKm ?? undefined,
      });
      toast.success("Maintenance completed — the car is available again.");
      onSaved(saved);
    } catch (err) {
      apiErrors(err, setErrors, "Could not complete the maintenance.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Complete maintenance" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-ink-muted">
          {MAINTENANCE_TYPE_LABELS[record.type]} · {record.description} · {record.car.title}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Completed on" error={errors.completedDate}>
            {(id) => <input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />}
          </Field>
          <Field
            label="Odometer (km)"
            error={errors.mileage}
            hint={currentMileage !== undefined ? `Last recorded: ${formatKm(currentMileage)}` : undefined}
          >
            {(id) => (
              <input id={id} inputMode="numeric" value={mileage} onChange={(e) => setMileage(e.target.value)} className={inputClass} />
            )}
          </Field>
        </div>
        <Field label="Final cost" error={errors.cost}>
          {(id) => <input id={id} inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} className={inputClass} />}
        </Field>
        <fieldset className="rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-semibold text-navy">Next service (optional)</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Date" error={errors.nextServiceDate}>
              {(id) => (
                <input id={id} type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className={inputClass} />
              )}
            </Field>
            <Field label="At (km)" error={errors.nextServiceMileage}>
              {(id) => (
                <input
                  id={id}
                  inputMode="numeric"
                  value={nextMileage}
                  onChange={(e) => setNextMileage(e.target.value)}
                  className={inputClass}
                />
              )}
            </Field>
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            Mark as done
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
