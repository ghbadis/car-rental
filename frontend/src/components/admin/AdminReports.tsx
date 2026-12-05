"use client";

import Link from "next/link";
import { useState } from "react";
import { BarChart3, CalendarCheck, Clock, Gauge, Percent, Route, Table2, Wallet } from "lucide-react";
import { getReport } from "@/lib/api/admin";
import { useApi } from "@/hooks/use-api";
import { BOOKING_STATUS_LABELS, formatPrice } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { BookingStatus } from "@/types/booking";
import type { Report } from "@/types/admin";
import { cn } from "@/lib/utils";
import { AdminPageTitle, StatCard } from "./AdminBits";
import { formatDate, formatKm, inputClass, SectionCard } from "./ui";

const STATUS_ORDER: BookingStatus[] = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const count = new Intl.NumberFormat("en-US");

function monthLabel(ym: string, withYear = false) {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", withYear ? { month: "long", year: "numeric" } : { month: "short" }).format(
    new Date(y, m - 1, 1),
  );
}

/** Round axis maximum and step: 1, 2, 2.5 or 5 × 10^n, about 4 intervals. */
function niceScale(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 4, step: 1 };
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  return { top: Math.ceil(max / step) * step, step };
}

function compact(v: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v);
}

/**
 * Single-series column chart: one brand colour, thin bars with a rounded data end and a square
 * baseline, recessive gridlines, a hover tooltip per bar. The title names the series (no legend).
 */
function ColumnChart({
  data,
  format,
  axisFormat = compact,
  label,
}: {
  data: { key: string; label: string; full: string; value: number }[];
  format: (v: number) => string;
  axisFormat?: (v: number) => string;
  label: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const { top, step } = niceScale(Math.max(...data.map((d) => d.value), 0));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const H = 200;

  return (
    <div className="flex gap-2" role="img" aria-label={label}>
      {/* y axis */}
      <div className="relative w-10 shrink-0 text-right text-[0.7rem] text-ink-muted tabular-nums" style={{ height: H }}>
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: H - (t / top) * H }}>
            {axisFormat(t)}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="relative" style={{ height: H }}>
          {ticks.map((t) => (
            <div
              key={t}
              className={cn("absolute inset-x-0 border-t", t === 0 ? "border-slate-300" : "border-slate-100")}
              style={{ top: H - (t / top) * H }}
            />
          ))}
          <div className="absolute inset-0 flex items-end">
            {data.map((d, i) => {
              const h = top ? (d.value / top) * H : 0;
              return (
                <div
                  key={d.key}
                  className="relative flex h-full flex-1 items-end justify-center"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  tabIndex={0}
                  aria-label={`${d.full}: ${format(d.value)}`}
                >
                  {hover === i && <div className="absolute inset-y-0 inset-x-0.5 rounded-md bg-slate-100/70" />}
                  <div
                    className="relative w-full max-w-6 rounded-t-[4px] bg-brand-600"
                    style={{ height: d.value > 0 ? Math.max(h, 2) : 0 }}
                  />
                  {hover === i && (
                    <div
                      className="pointer-events-none absolute z-10 rounded-lg bg-navy px-2.5 py-1.5 text-center text-xs whitespace-nowrap text-white shadow-lg"
                      style={{ bottom: Math.max(h, 2) + 8 }}
                    >
                      <p className="text-white/70">{d.full}</p>
                      <p className="font-semibold tabular-nums">{format(d.value)}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-2 flex">
          {data.map((d, i) => (
            <span
              key={d.key}
              className={cn(
                "flex-1 text-center text-[0.7rem] text-ink-muted",
                // Thin out labels on long ranges.
                data.length > 12 && i % Math.ceil(data.length / 12) !== 0 && "invisible",
              )}
            >
              {d.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MonthsTable({ report }: { report: Report }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="text-xs font-bold tracking-wide text-ink-muted uppercase">
          <tr>
            <th className="py-2 pr-4">Month</th>
            <th className="py-2 pr-4 text-right">Reservations</th>
            <th className="py-2 pr-4 text-right">Rental days</th>
            <th className="py-2 text-right">Revenue</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {report.months.map((m) => (
            <tr key={m.month}>
              <td className="py-2 pr-4 text-navy">{monthLabel(m.month, true)}</td>
              <td className="py-2 pr-4 text-right text-navy tabular-nums">{m.bookings}</td>
              <td className="py-2 pr-4 text-right text-navy tabular-nums">{m.rentalDays}</td>
              <td className="py-2 text-right font-semibold text-navy tabular-nums">{formatPrice(m.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminReports() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [view, setView] = useState<"chart" | "table">("chart");
  const result = useApi(`admin:report:${from}:${to}`, (signal) =>
    getReport({ from: from || undefined, to: to || undefined }, signal),
  );

  const months = (r: Report, pick: (m: Report["months"][number]) => number) =>
    r.months.map((m) => ({ key: m.month, label: monthLabel(m.month), full: monthLabel(m.month, true), value: pick(m) }));

  return (
    <>
      <AdminPageTitle title="Reports" subtitle="Activity over a period. Reservations are counted on their pickup date (confirmed, ongoing and completed).">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-ink-muted">
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={cn(inputClass, "mt-1 w-44")} />
          </label>
          <label className="text-xs font-semibold text-ink-muted">
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={cn(inputClass, "mt-1 w-44")} />
          </label>
          {(from || to) && (
            <button
              type="button"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
              className="h-11 text-sm font-semibold text-brand hover:underline"
            >
              Last 12 months
            </button>
          )}
        </div>
      </AdminPageTitle>

      {result.status === "loading" && <Skeleton className="h-[560px] rounded-3xl" aria-busy="true" />}
      {result.status === "error" && <ErrorState message={result.error.message} onRetry={result.retry} />}
      {result.status === "success" && (
        <>
          <p className="mb-4 text-sm text-ink-muted">
            Period: <span className="font-semibold text-navy">{formatDate(result.data.from)}</span> →{" "}
            <span className="font-semibold text-navy">{formatDate(result.data.to)}</span>
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard label="Reservations" value={count.format(result.data.bookings)} icon={CalendarCheck} />
            <StatCard
              label="Revenue (booked)"
              value={formatPrice(result.data.revenue)}
              hint={`${formatPrice(result.data.collected)} collected in payments`}
              icon={Wallet}
              accent="bg-green-100 text-green-700"
            />
            <StatCard
              label="Fleet utilization"
              value={`${result.data.utilizationPercent}%`}
              hint="Rented days / available car-days"
              icon={Percent}
              accent="bg-sky-100 text-sky-700"
            />
            <StatCard label="Rental days" value={count.format(result.data.rentalDays)} icon={Clock} accent="bg-navy/10 text-navy" />
            <StatCard
              label="Average rental"
              value={`${result.data.averageRentalDays} days`}
              icon={Gauge}
              accent="bg-violet-100 text-violet-700"
            />
            <StatCard
              label="Distance driven"
              value={formatKm(result.data.distanceKm)}
              hint="Returned rentals"
              icon={Route}
              accent="bg-amber-100 text-amber-700"
            />
          </div>

          <div className="mt-6 flex justify-end">
            <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-border" role="group" aria-label="Display">
              {(
                [
                  ["chart", "Charts", BarChart3],
                  ["table", "Table", Table2],
                ] as const
              ).map(([v, label, Icon]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold",
                    view === v ? "bg-navy text-white" : "text-navy hover:bg-surface",
                  )}
                >
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
          </div>

          {view === "chart" ? (
            <div className="mt-3 grid gap-6 xl:grid-cols-2">
              <SectionCard title="Revenue per month">
                <ColumnChart
                  label="Revenue per month"
                  data={months(result.data, (m) => m.revenue)}
                  format={formatPrice}
                />
              </SectionCard>
              <SectionCard title="Reservations per month">
                <ColumnChart
                  label="Reservations per month"
                  data={months(result.data, (m) => m.bookings)}
                  format={(v) => `${v} reservation${v === 1 ? "" : "s"}`}
                  axisFormat={(v) => (Number.isInteger(v) ? String(v) : "")}
                />
              </SectionCard>
            </div>
          ) : (
            <SectionCard title="Monthly figures" className="mt-3">
              <MonthsTable report={result.data} />
            </SectionCard>
          )}

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <SectionCard title="Top vehicles" className="xl:col-span-2">
              {result.data.topCars.length === 0 ? (
                <p className="text-sm text-ink-muted">No rental in this period.</p>
              ) : (
                <div className="-mx-6 overflow-x-auto">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="border-y border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
                      <tr>
                        <th className="px-6 py-2.5">Vehicle</th>
                        <th className="px-6 py-2.5 text-right">Reservations</th>
                        <th className="px-6 py-2.5 text-right">Days</th>
                        <th className="px-6 py-2.5 text-right">Distance</th>
                        <th className="px-6 py-2.5 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.data.topCars.map((c) => (
                        <tr key={c.car.id}>
                          <td className="px-6 py-2.5">
                            <Link href={`/admin/cars/${c.car.id}`} className="font-semibold text-navy hover:text-brand">
                              {c.car.title}
                            </Link>
                            {c.car.plateNumber && <span className="ml-2 font-mono text-xs text-ink-muted">{c.car.plateNumber}</span>}
                          </td>
                          <td className="px-6 py-2.5 text-right text-navy tabular-nums">{c.bookings}</td>
                          <td className="px-6 py-2.5 text-right text-navy tabular-nums">{c.rentalDays}</td>
                          <td className="px-6 py-2.5 text-right text-navy tabular-nums">{formatKm(c.distanceKm)}</td>
                          <td className="px-6 py-2.5 text-right font-semibold text-navy tabular-nums">{formatPrice(c.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionCard>

            <SectionCard title="Reservations received by status">
              <ul className="space-y-2 text-sm">
                {STATUS_ORDER.map((s) => (
                  <li key={s} className="flex justify-between border-b border-border pb-2 last:border-0">
                    <span className="text-navy">{BOOKING_STATUS_LABELS[s]}</span>
                    <span className="font-semibold text-navy tabular-nums">{result.data.statusBreakdown[s] ?? 0}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-muted">Counted on the date the request was received.</p>
            </SectionCard>
          </div>
        </>
      )}
    </>
  );
}
