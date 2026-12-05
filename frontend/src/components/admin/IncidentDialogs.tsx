"use client";

import { useState } from "react";
import { toast } from "sonner";
import { createIncident, updateIncident } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import type { Incident, IncidentStatus, IncidentType } from "@/types/admin";
import {
  errorMessage,
  Field,
  INCIDENT_STATUS_LABELS,
  INCIDENT_TYPE_LABELS,
  inputClass,
  Modal,
  PrimaryButton,
  SecondaryButton,
} from "./ui";

const TYPES = Object.keys(INCIDENT_TYPE_LABELS) as IncidentType[];
const STATUSES = Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[];

function parseAmount(value: string): number | null {
  const v = value.trim().replace(",", ".");
  return v === "" ? null : Number(v);
}

function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const handle = (err: unknown, fallback: string) => {
    if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
    else toast.error(errorMessage(err, fallback));
  };
  return { errors, setErrors, handle };
}

/** Report a new incident or claim. `car` is fixed when opened from a booking or a car. */
export function ReportIncidentDialog({
  car,
  cars,
  bookingId,
  onClose,
  onCreated,
}: {
  car?: { id: number; title: string };
  /** Choice of cars when no car is fixed. */
  cars?: { id: number; title: string }[];
  bookingId?: number;
  onClose: () => void;
  onCreated: (incident: Incident) => void;
}) {
  const [carId, setCarId] = useState<string>(car ? String(car.id) : "");
  const [type, setType] = useState<IncidentType>("DAMAGE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cost, setCost] = useState("");
  const [charged, setCharged] = useState(false);
  const [busy, setBusy] = useState(false);
  const { errors, setErrors, handle } = useFieldErrors();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(cost);
    const local: Record<string, string> = {};
    if (!carId) local.carId = "Choose a car";
    if (!title.trim()) local.title = "Title is required";
    if (amount !== null && (Number.isNaN(amount) || amount < 0)) local.cost = "Enter a valid amount";
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const created = await createIncident({
        carId: Number(carId),
        bookingId: bookingId ?? null,
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        cost: amount,
        chargedToCustomer: bookingId ? charged : false,
      });
      toast.success("Incident recorded.");
      onCreated(created);
    } catch (err) {
      handle(err, "Could not record the incident.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Report an incident" onClose={onClose}>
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
        <Field label="Type" error={errors.type}>
          {(id) => (
            <select id={id} value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={inputClass}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {INCIDENT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Title" error={errors.title}>
          {(id) => (
            <input
              id={id}
              value={title}
              maxLength={150}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Scratch on the rear bumper"
              aria-invalid={!!errors.title}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Details" error={errors.description}>
          {(id) => (
            <textarea
              id={id}
              rows={3}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} h-auto py-2.5`}
            />
          )}
        </Field>
        <Field label="Estimated cost" error={errors.cost} hint="Optional — can be completed later.">
          {(id) => (
            <input
              id={id}
              inputMode="decimal"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              aria-invalid={!!errors.cost}
              className={inputClass}
            />
          )}
        </Field>
        {bookingId && (
          <label className="flex items-center gap-2.5 text-sm text-navy">
            <input
              type="checkbox"
              checked={charged}
              onChange={(e) => setCharged(e.target.checked)}
              className="size-4 accent-brand"
            />
            Charge the cost to the customer (added to the invoice)
          </label>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            Record incident
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}

/** Follow up an incident: status, cost, resolution. */
export function UpdateIncidentDialog({
  incident,
  onClose,
  onUpdated,
}: {
  incident: Incident;
  onClose: () => void;
  onUpdated: (incident: Incident) => void;
}) {
  const [status, setStatus] = useState<IncidentStatus>(incident.status);
  const [cost, setCost] = useState(incident.cost === null ? "" : String(incident.cost));
  const [charged, setCharged] = useState(incident.chargedToCustomer);
  const [resolution, setResolution] = useState(incident.resolution ?? "");
  const [busy, setBusy] = useState(false);
  const { errors, setErrors, handle } = useFieldErrors();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(cost);
    if (amount !== null && (Number.isNaN(amount) || amount < 0)) {
      setErrors({ cost: "Enter a valid amount" });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const updated = await updateIncident(incident.id, {
        status,
        cost: amount ?? undefined,
        chargedToCustomer: incident.bookingId ? charged : undefined,
        resolution: resolution.trim(),
      });
      toast.success("Incident updated.");
      onUpdated(updated);
    } catch (err) {
      handle(err, "Could not update the incident.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={incident.title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-ink-muted">
          {INCIDENT_TYPE_LABELS[incident.type]} · {incident.car.title}
          {incident.bookingReference && <> · {incident.bookingReference}</>}
        </p>
        {incident.description && (
          <p className="rounded-xl bg-surface px-4 py-3 text-sm whitespace-pre-line text-navy">{incident.description}</p>
        )}
        <Field label="Status">
          {(id) => (
            <select id={id} value={status} onChange={(e) => setStatus(e.target.value as IncidentStatus)} className={inputClass}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {INCIDENT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Cost" error={errors.cost}>
          {(id) => (
            <input
              id={id}
              inputMode="decimal"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              aria-invalid={!!errors.cost}
              className={inputClass}
            />
          )}
        </Field>
        {incident.bookingId && (
          <label className="flex items-center gap-2.5 text-sm text-navy">
            <input
              type="checkbox"
              checked={charged}
              onChange={(e) => setCharged(e.target.checked)}
              className="size-4 accent-brand"
            />
            Charge the cost to the customer
          </label>
        )}
        <Field label="Resolution / notes" error={errors.resolution}>
          {(id) => (
            <textarea
              id={id}
              rows={3}
              maxLength={4000}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className={`${inputClass} h-auto py-2.5`}
            />
          )}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <SecondaryButton type="button" onClick={onClose}>
            Cancel
          </SecondaryButton>
          <PrimaryButton type="submit" busy={busy}>
            Save
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
}
