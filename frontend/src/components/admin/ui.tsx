"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type {
  IncidentStatus,
  IncidentType,
  MaintenanceStatus,
  MaintenanceType,
  OperationalStatus,
  PaymentKind,
  PaymentMethod,
} from "@/types/admin";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------- labels

export const OPERATIONAL_LABELS: Record<OperationalStatus, string> = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  RENTED: "On rental",
  MAINTENANCE: "Maintenance",
  UNAVAILABLE: "Unavailable",
};

export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  RENTAL: "Rental",
  EXTRA: "Extra charges",
  DEPOSIT: "Deposit received",
  DEPOSIT_REFUND: "Deposit refund",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: "Cash",
  CARD: "Card",
  TRANSFER: "Bank transfer",
  CHEQUE: "Cheque",
};

export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  DAMAGE: "Damage",
  ACCIDENT: "Accident",
  BREAKDOWN: "Breakdown",
  COMPLAINT: "Customer complaint",
  OTHER: "Other",
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
};

export const MAINTENANCE_TYPE_LABELS: Record<MaintenanceType, string> = {
  SERVICE: "Service",
  REPAIR: "Repair",
  TIRES: "Tyres",
  INSPECTION: "Inspection",
  CLEANING: "Cleaning",
  OTHER: "Other",
};

export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

const pill = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ring-1 ring-inset";

const TONES = {
  green: "bg-green-100 text-green-800 ring-green-200",
  amber: "bg-amber-100 text-amber-800 ring-amber-200",
  red: "bg-red-100 text-red-800 ring-red-200",
  sky: "bg-sky-100 text-sky-800 ring-sky-200",
  violet: "bg-violet-100 text-violet-800 ring-violet-200",
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
} as const;

export function Pill({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={cn(pill, TONES[tone])}>{children}</span>;
}

const OPERATIONAL_TONE: Record<OperationalStatus, keyof typeof TONES> = {
  AVAILABLE: "green",
  RESERVED: "violet",
  RENTED: "sky",
  MAINTENANCE: "amber",
  UNAVAILABLE: "red",
};

export function OperationalBadge({ status }: { status: OperationalStatus }) {
  return <Pill tone={OPERATIONAL_TONE[status]}>{OPERATIONAL_LABELS[status]}</Pill>;
}

export function IncidentStatusBadge({ status }: { status: IncidentStatus }) {
  const tone = status === "OPEN" ? "red" : status === "IN_PROGRESS" ? "amber" : "green";
  return <Pill tone={tone}>{INCIDENT_STATUS_LABELS[status]}</Pill>;
}

export function MaintenanceStatusBadge({ status }: { status: MaintenanceStatus }) {
  const tone = { SCHEDULED: "violet", IN_PROGRESS: "amber", DONE: "green", CANCELLED: "slate" } as const;
  return <Pill tone={tone[status]}>{MAINTENANCE_STATUS_LABELS[status]}</Pill>;
}

// ---------------------------------------------------------------- formatting

const km = new Intl.NumberFormat("en-US");

export function formatKm(value: number | null | undefined) {
  return value === null || value === undefined ? "—" : `${km.format(value)} km`;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(
    new Date(y, m - 1, d),
  );
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function errorMessage(err: unknown, fallback = "Something went wrong.") {
  if (err instanceof ApiError) return Object.values(err.fieldErrors)[0] ?? err.message;
  return fallback;
}

// ---------------------------------------------------------------- form bits

export const inputClass =
  "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm text-navy outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 aria-invalid:border-destructive disabled:opacity-60";

export function Field({
  label,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: (id: string) => React.ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-navy">
        {label}
      </label>
      {children(id)}
      {error ? (
        <p className="mt-1 text-xs font-medium text-destructive">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

export function PrimaryButton({
  busy,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button
      {...props}
      disabled={busy || props.disabled}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand transition hover:bg-brand-600 disabled:opacity-60",
        className,
      )}
    >
      {busy && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-navy ring-1 ring-border transition hover:bg-surface disabled:opacity-50",
        className,
      )}
    />
  );
}

/** Downloads a file and reports errors as toasts. */
export function DownloadButton({
  onDownload,
  children,
  className,
}: {
  onDownload: () => Promise<void>;
  children: React.ReactNode;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <SecondaryButton
      type="button"
      disabled={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        try {
          await onDownload();
        } catch (err) {
          toast.error(errorMessage(err, "Could not download the file."));
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
      {children}
    </SecondaryButton>
  );
}

// ---------------------------------------------------------------- modal

/** Accessible dialog: closes with Escape or the backdrop, focuses its first field. */
export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>("input, select, textarea, button:not([data-close])");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7",
          wide ? "sm:max-w-2xl" : "sm:max-w-md",
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-heading text-lg font-bold text-navy">
            {title}
          </h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-ink-muted hover:bg-surface"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  icon: Icon,
  action,
  children,
  className,
}: {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border border-border bg-white p-6 shadow-card", className)}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          {Icon && <Icon className="size-5 text-brand" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
