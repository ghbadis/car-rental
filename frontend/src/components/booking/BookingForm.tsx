"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CalendarDays, CalendarX2, Clock, Loader2, Lock, MapPin, Send, UserRound } from "lucide-react";
import type { CarDetail } from "@/types/car";
import { createBooking } from "@/lib/api/bookings";
import { getBookedPeriods } from "@/lib/api/cars";
import { useApi } from "@/hooks/use-api";
import { formatDateTime, parseLocalDateTime } from "@/lib/format";
import { ApiError } from "@/lib/api/client";
import { LOCATIONS, TIME_SLOTS } from "@/lib/constants";
import { combineDateTime, estimateRentalDays, estimateTotal, toApiDateTime, toDateInputValue } from "@/lib/pricing";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { BookingSummary } from "./BookingSummary";
import {
  type BookingFormErrors,
  type BookingFormValues,
  mapServerErrors,
  validateBooking,
} from "./booking-validation";

function initialValues(): BookingFormValues {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const ret = new Date(tomorrow);
  ret.setDate(ret.getDate() + 3);
  return {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    idDocumentNumber: "",
    pickupDate: toDateInputValue(tomorrow),
    pickupTime: "10:00",
    returnDate: toDateInputValue(ret),
    returnTime: "10:00",
    pickupLocation: LOCATIONS[0],
    returnLocation: LOCATIONS[0],
    sameReturnLocation: true,
    website: "",
  };
}

export function BookingForm({ car }: { car: CarDetail }) {
  const router = useRouter();
  const [values, setValues] = useState<BookingFormValues>(initialValues);
  const [errors, setErrors] = useState<BookingFormErrors>({});
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [today] = useState(() => toDateInputValue(new Date()));

  const maxDays = car.rentalConditions.maxRentalDays;
  const pickup = combineDateTime(values.pickupDate, values.pickupTime);
  const ret = combineDateTime(values.returnDate, values.returnTime);
  const days = estimateRentalDays(pickup, ret);
  const total = estimateTotal(car.pricePerDay, days);
  const returnLocation = values.sameReturnLocation ? values.pickupLocation : values.returnLocation;

  // Periods already taken by other reservations: the server refuses overlapping requests.
  const booked = useApi(`booked-periods:${car.id}`, (signal) => getBookedPeriods(car.id, signal));
  const periods = booked.data ?? [];
  const clash =
    pickup && ret && ret > pickup
      ? periods.find((p) => pickup < parseLocalDateTime(p.returnAt) && ret > parseLocalDateTime(p.pickupAt))
      : undefined;

  const set = <K extends keyof BookingFormValues>(key: K, value: BookingFormValues[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    // After the first submit attempt, re-validate live so errors disappear as they are fixed.
    if (touched) setErrors(validateBooking(next, maxDays));
  };

  const errorCount = useMemo(() => Object.keys(errors).length, [errors]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    const found = validateBooking(values, maxDays);
    setErrors(found);
    if (Object.keys(found).length === 0 && clash) {
      toast.error("This car is already reserved during part of the selected period. Please choose other dates.");
      document.getElementById("field-pickupDate")?.focus();
      return;
    }
    if (Object.keys(found).length > 0) {
      toast.error("Please correct the highlighted fields.");
      const first = Object.keys(found)[0];
      document.getElementById(`field-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createBooking({
        carId: car.id,
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        idDocumentNumber: values.idDocumentNumber.trim() || undefined,
        pickupAt: toApiDateTime(values.pickupDate, values.pickupTime),
        returnAt: toApiDateTime(values.returnDate, values.returnTime),
        pickupLocation: values.pickupLocation,
        returnLocation,
        website: values.website,
      });
      toast.success("Booking request sent!");
      router.push(`/booking/confirmation/${booking.reference}`);
    } catch (err) {
      setSubmitting(false);
      if (err instanceof ApiError) {
        if (Object.keys(err.fieldErrors).length > 0) setErrors(mapServerErrors(err.fieldErrors));
        toast.error(err.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        {touched && errorCount > 0 && (
          <div role="alert" className="rounded-2xl border border-destructive/30 bg-red-50 px-5 py-4 text-sm text-destructive">
            Please correct {errorCount} {errorCount === 1 ? "field" : "fields"} below before submitting.
          </div>
        )}

        <FormCard icon={UserRound} title="Your information" subtitle="We'll use these details to confirm your booking.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id="firstName" label="First name" required value={values.firstName} error={errors.firstName}
              autoComplete="given-name" maxLength={60} onChange={(v) => set("firstName", v)} />
            <TextField id="lastName" label="Last name" required value={values.lastName} error={errors.lastName}
              autoComplete="family-name" maxLength={60} onChange={(v) => set("lastName", v)} />
            <TextField id="email" label="Email" type="email" required value={values.email} error={errors.email}
              autoComplete="email" maxLength={120} placeholder="you@example.com" onChange={(v) => set("email", v)} />
            <TextField id="phone" label="Phone number" type="tel" required value={values.phone} error={errors.phone}
              autoComplete="tel" maxLength={20} placeholder="+1 555 000 0000" onChange={(v) => set("phone", v)} />
            <TextField id="idDocumentNumber" label="CIN or passport number" hint="Optional" value={values.idDocumentNumber}
              error={errors.idDocumentNumber} maxLength={30} className="sm:col-span-2"
              onChange={(v) => set("idDocumentNumber", v)} />
          </div>
          {/* Honeypot: invisible to humans, tempting for bots. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" value={values.website}
              onChange={(e) => set("website", e.target.value)} />
          </div>
        </FormCard>

        <FormCard icon={CalendarDays} title="Rental details" subtitle="Choose when and where you'd like to pick up and return the car.">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField id="pickupDate" label="Pickup date" type="date" required min={today} value={values.pickupDate}
              error={errors.pickupDate} onChange={(v) => set("pickupDate", v)} />
            <TimeField id="pickupTime" label="Pickup time" value={values.pickupTime} error={errors.pickupTime}
              onChange={(v) => set("pickupTime", v)} />
            <TextField id="returnDate" label="Return date" type="date" required min={values.pickupDate || today}
              value={values.returnDate} error={errors.returnDate} onChange={(v) => set("returnDate", v)} />
            <TimeField id="returnTime" label="Return time" value={values.returnTime} error={errors.returnTime}
              onChange={(v) => set("returnTime", v)} />

            <LocationField id="pickupLocation" label="Pickup location" value={values.pickupLocation}
              error={errors.pickupLocation} onChange={(v) => set("pickupLocation", v)} className="sm:col-span-2" />

            <div className="flex items-center gap-2.5 sm:col-span-2">
              <Checkbox
                id="sameReturnLocation"
                checked={values.sameReturnLocation}
                onCheckedChange={(v) => set("sameReturnLocation", v === true)}
                className="border-navy/30 data-[state=checked]:border-brand data-[state=checked]:bg-brand"
              />
              <Label htmlFor="sameReturnLocation" className="cursor-pointer text-sm text-navy/85">
                Return the car to the same location
              </Label>
            </div>

            {!values.sameReturnLocation && (
              <LocationField id="returnLocation" label="Return location" value={values.returnLocation}
                error={errors.returnLocation} onChange={(v) => set("returnLocation", v)} className="sm:col-span-2" />
            )}
          </div>

          {clash && (
            <div role="alert" className="mt-5 rounded-xl border border-destructive/30 bg-red-50 px-4 py-3 text-sm text-destructive">
              This car is already reserved from {formatDateTime(clash.pickupAt)} to {formatDateTime(clash.returnAt)}.
              Please choose dates outside the periods below.
            </div>
          )}
          {periods.length > 0 && (
            <div className="mt-5 rounded-xl bg-surface px-4 py-3">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy">
                <CalendarX2 className="size-4 text-brand" /> Already reserved
              </p>
              <ul className="space-y-1 text-sm text-navy/80">
                {periods.slice(0, 8).map((p) => (
                  <li key={`${p.pickupAt}-${p.returnAt}`}>
                    {formatDateTime(p.pickupAt)} → {formatDateTime(p.returnAt)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </FormCard>

        <div className="rounded-2xl border border-border bg-white p-6 shadow-card">
          <button
            type="submit"
            disabled={submitting}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white shadow-brand transition hover:bg-brand-600 disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            {submitting ? "Sending your request…" : "Submit Booking Request"}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
            <Lock className="size-3.5" />
            No account and no payment required. Your request will be reviewed and confirmed by our team.
          </p>
        </div>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <BookingSummary
          car={car}
          pickup={pickup}
          ret={ret}
          pickupLocation={values.pickupLocation}
          returnLocation={returnLocation}
          days={days}
          total={total}
        />
      </aside>
    </form>
  );
}

/* ------------------------------------------------------------------ */

function FormCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="relative rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8">
      <div className="mb-6 flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
          <Icon className="size-5" />
        </span>
        <div>
          <h2 className="font-heading text-lg font-bold text-navy">{title}</h2>
          <p className="text-sm text-ink-muted">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

const inputClass = (error?: string) =>
  cn(
    "h-12 w-full rounded-xl border bg-white px-4 text-[0.95rem] text-navy shadow-xs outline-none transition placeholder:text-ink-muted/70 focus:ring-4",
    error ? "border-destructive focus:ring-destructive/15" : "border-input focus:border-brand focus:ring-brand/15",
  );

function FieldShell({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={`field-${id}`} className="flex items-center gap-1 text-sm font-semibold text-navy">
        {label}
        {required && <span className="text-brand">*</span>}
        {hint && <span className="ml-1 font-normal text-ink-muted">({hint})</span>}
      </label>
      {children}
      {error && (
        <p id={`field-${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  required,
  hint,
  type = "text",
  className,
  ...rest
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  required?: boolean;
  hint?: string;
  type?: string;
  className?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "id">) {
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={`field-${id}`}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `field-${id}-error` : undefined}
        aria-required={required}
        className={inputClass(error)}
        {...rest}
      />
    </FieldShell>
  );
}

function TimeField({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <FieldShell id={id} label={label} required error={error}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={`field-${id}`} aria-invalid={!!error} className={cn(inputClass(error), "h-12! justify-between")}>
          <span className="flex items-center gap-2">
            <Clock className="size-4 text-ink-muted" />
            <SelectValue placeholder="Select a time" />
          </span>
        </SelectTrigger>
        <SelectContent position="popper" className="max-h-64">
          {TIME_SLOTS.map((t) => (
            <SelectItem key={t} value={t}>
              {t}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}

function LocationField({
  id,
  label,
  value,
  onChange,
  error,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  className?: string;
}) {
  return (
    <FieldShell id={id} label={label} required error={error} className={className}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={`field-${id}`} aria-invalid={!!error} className={cn(inputClass(error), "h-12! w-full justify-between")}>
          <span className="flex items-center gap-2 truncate">
            <MapPin className="size-4 text-ink-muted" />
            <SelectValue placeholder="Select a location" />
          </span>
        </SelectTrigger>
        <SelectContent position="popper">
          {LOCATIONS.map((l) => (
            <SelectItem key={l} value={l}>
              {l}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldShell>
  );
}
