"use client";

import Link from "next/link";
import { useState } from "react";
import { History, Loader2, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCar, getAdminCars, updateCar } from "@/lib/api/admin";
import { useAdminSession } from "@/lib/admin/session";
import { CarImage } from "@/components/shared/CarImage";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/hooks/use-api";
import { AVAILABILITY_LABELS, carTitle } from "@/lib/format";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/cars/Pagination";
import { Skeleton } from "@/components/ui/skeleton";
import type { CarAvailability } from "@/types/car";
import type { AdminCar, CarUpdate } from "@/types/admin";
import { cn } from "@/lib/utils";
import { AdminPageTitle } from "./AdminBits";
import { errorMessage, formatKm, OperationalBadge } from "./ui";
import { useUrlFilters } from "./useUrlFilters";

const AVAILABILITIES = ["AVAILABLE", "UNAVAILABLE", "MAINTENANCE"] as const satisfies readonly CarAvailability[];
const PAGE_SIZE = 15;

function PriceEditor({ car, busy, onSave }: { car: AdminCar; busy: boolean; onSave: (price: number) => void }) {
  const [value, setValue] = useState(String(car.pricePerDay));
  const parsed = Number(value);
  const valid = value !== "" && Number.isFinite(parsed) && parsed >= 1 && parsed <= 99999.99;
  const dirty = valid && parsed !== car.pricePerDay;

  return (
    <form
      className="flex items-center justify-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (dirty) onSave(Math.round(parsed * 100) / 100);
      }}
    >
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-muted">$</span>
        <input
          type="number"
          min={1}
          step="0.01"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`Daily price for ${carTitle(car)}`}
          aria-invalid={!valid}
          className="h-9 w-24 rounded-lg border border-input bg-white pr-2 pl-6 text-right text-navy tabular-nums outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 aria-invalid:border-destructive"
        />
      </div>
      <button
        type="submit"
        disabled={!dirty || busy}
        className="h-9 rounded-lg bg-navy px-3 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-30"
      >
        Save
      </button>
    </form>
  );
}

export function AdminCars() {
  const { filter: availability, search, page, searchInput, setSearchInput, update } = useUrlFilters(
    "availability",
    AVAILABILITIES,
  );
  const [overrides, setOverrides] = useState<Record<number, AdminCar>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [removed, setRemoved] = useState<number[]>([]);
  const session = useAdminSession();
  const isAdmin = session?.user.role === "ADMIN";

  const remove = async (car: AdminCar) => {
    const title = carTitle(car);
    if (!window.confirm(`Delete ${title}? A car with rental history is archived instead (hidden from the site, history kept).`)) {
      return;
    }
    setBusyId(car.id);
    try {
      const res = await deleteCar(car.id);
      setRemoved((r) => [...r, car.id]);
      toast.success(res.archived ? `${title} archived (it has history).` : `${title} deleted.`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the car."));
    } finally {
      setBusyId(null);
    }
  };

  const result = useApi(`admin:cars:${availability ?? ""}:${search}:${page}`, (signal) =>
    getAdminCars({ availability, search, page, size: PAGE_SIZE }, signal),
  );

  const save = async (car: AdminCar, change: CarUpdate, message: string) => {
    setBusyId(car.id);
    try {
      const updated = await updateCar(car.id, change);
      setOverrides((o) => ({ ...o, [updated.id]: updated }));
      toast.success(message);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update the car.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <AdminPageTitle title="Cars" subtitle="Fleet, live vehicle status, mileage, prices and photos.">
        <Link
          href="/admin/cars/new"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand hover:bg-brand-600"
        >
          <Plus className="size-4" /> Add a car
        </Link>
      </AdminPageTitle>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <select
          value={availability ?? ""}
          onChange={(e) =>
            update({ filter: AVAILABILITIES.find((a) => a === e.target.value), page: 0 })
          }
          aria-label="Filter by availability"
          className="h-11 rounded-xl border border-input bg-white px-3 text-sm font-semibold text-navy outline-none focus:border-brand"
        >
          <option value="">All availabilities</option>
          {AVAILABILITIES.map((a) => (
            <option key={a} value={a}>
              {AVAILABILITY_LABELS[a]}
            </option>
          ))}
        </select>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-muted" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Brand, model or plate…"
            aria-label="Search cars"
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
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="border-b border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
                <tr>
                  <th className="px-5 py-3">Car</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Mileage</th>
                  <th className="px-5 py-3">Availability</th>
                  <th className="px-5 py-3 text-center">Featured</th>
                  <th className="px-5 py-3 text-right">Price / day</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.data.content.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center text-ink-muted">
                      No cars match these filters.
                    </td>
                  </tr>
                )}
                {result.data.content.filter((row) => !removed.includes(row.id)).map((row) => {
                  const car = overrides[row.id] ?? row;
                  const busy = busyId === car.id;
                  const title = carTitle(car);
                  return (
                    <tr key={car.id} className="hover:bg-surface/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                            <CarImage src={car.mainImageUrl} alt="" sizes="80px" />
                          </div>
                          <div>
                            <Link href={`/admin/cars/${car.id}`} className="font-semibold text-navy hover:text-brand">
                              {title}
                            </Link>
                            <p className="text-xs text-ink-muted">
                              {car.plateNumber ? <span className="font-mono font-semibold">{car.plateNumber}</span> : "No plate"}
                              {` · ${car.year} · ${car.category.name}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-2">
                          <OperationalBadge status={car.operationalStatus} />
                          {busy && <Loader2 className="size-4 animate-spin text-ink-muted" />}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-navy tabular-nums">{formatKm(car.currentMileage)}</td>
                      <td className="px-5 py-3">
                        <select
                          value={car.availability}
                          disabled={busy}
                          onChange={(e) => {
                            const value = AVAILABILITIES.find((a) => a === e.target.value);
                            if (value) save(car, { availability: value }, `${title}: ${AVAILABILITY_LABELS[value].toLowerCase()}.`);
                          }}
                          aria-label={`Availability of ${title}`}
                          className="h-9 rounded-lg border border-input bg-white px-2 text-sm text-navy outline-none focus:border-brand disabled:opacity-50"
                        >
                          {AVAILABILITIES.map((a) => (
                            <option key={a} value={a}>
                              {AVAILABILITY_LABELS[a]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 text-center">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            save(
                              car,
                              { featured: !car.featured },
                              car.featured ? `${title} removed from featured.` : `${title} is now featured.`,
                            )
                          }
                          aria-pressed={car.featured}
                          aria-label={`Featured: ${title}`}
                          className={cn(
                            "inline-grid size-9 place-items-center rounded-lg transition-colors disabled:opacity-50",
                            car.featured ? "bg-amber-100 text-amber-600" : "text-ink-muted hover:bg-surface",
                          )}
                        >
                          <Star className={cn("size-4.5", car.featured && "fill-current")} />
                        </button>
                      </td>
                      <td className="px-5 py-3">
                        <PriceEditor
                          key={car.pricePerDay}
                          car={car}
                          busy={busy}
                          onSave={(price) => save(car, { pricePerDay: price }, `${title}: price updated.`)}
                        />
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <Link
                            href={`/admin/cars/${car.id}`}
                            title="History"
                            aria-label={`History of ${title}`}
                            className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-navy"
                          >
                            <History className="size-4" />
                          </Link>
                          <Link
                            href={`/admin/cars/${car.id}/edit`}
                            title="Edit"
                            aria-label={`Edit ${title}`}
                            className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-navy"
                          >
                            <Pencil className="size-4" />
                          </Link>
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => remove(car)}
                              title="Delete"
                              aria-label={`Delete ${title}`}
                              className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <p className="text-sm text-ink-muted">
              {result.data.totalElements} car{result.data.totalElements === 1 ? "" : "s"}
            </p>
            <Pagination page={page} totalPages={result.data.totalPages} onPageChange={(p) => update({ page: p })} />
          </div>
        </>
      )}
    </>
  );
}
