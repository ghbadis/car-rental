import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { BookingStatus } from "@/types/booking";
import type { CarAvailability } from "@/types/car";
import { AVAILABILITY_LABELS, BOOKING_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<BookingStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  CONFIRMED: "bg-green-100 text-green-800 ring-green-200",
  IN_PROGRESS: "bg-sky-100 text-sky-800 ring-sky-200",
  CANCELLED: "bg-red-100 text-red-800 ring-red-200",
  COMPLETED: "bg-slate-100 text-slate-700 ring-slate-200",
};

const AVAILABILITY_STYLES: Record<CarAvailability, string> = {
  AVAILABLE: "bg-green-100 text-green-800 ring-green-200",
  UNAVAILABLE: "bg-red-100 text-red-800 ring-red-200",
  MAINTENANCE: "bg-amber-100 text-amber-800 ring-amber-200",
};

const pill = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ring-1 ring-inset";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={cn(pill, STATUS_STYLES[status])}>{BOOKING_STATUS_LABELS[status]}</span>;
}

export function AvailabilityBadge({ availability }: { availability: CarAvailability }) {
  return <span className={cn(pill, AVAILABILITY_STYLES[availability])}>{AVAILABILITY_LABELS[availability]}</span>;
}

export function AdminPageTitle({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-extrabold text-navy sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "bg-brand-50 text-brand",
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: LucideIcon;
  accent?: string;
  href?: string;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-ink-muted">{label}</p>
        <span className={cn("grid size-10 place-items-center rounded-xl", accent)}>
          <Icon className="size-5" />
        </span>
      </div>
      <p className="mt-2 font-heading text-3xl font-extrabold text-navy tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </>
  );
  const card = "block rounded-2xl border border-border bg-white p-5 shadow-card";
  return href ? (
    <Link href={href} className={cn(card, "transition hover:border-brand/40 hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={card}>{body}</div>
  );
}

/** Compact date-time for tables: "20 Dec 2026, 10:00". */
export function shortDateTime(value: string) {
  const [d, t = "00:00"] = value.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(y, m - 1, day, hh, mm));
}

export function formatInstant(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}
