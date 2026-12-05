"use client";

import { useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { CarFront, SlidersHorizontal, X } from "lucide-react";
import type { CarFiltersState, CarSort } from "@/types/car";
import { getBrands, getCars, getCategories } from "@/lib/api/cars";
import { useApi } from "@/hooks/use-api";
import { countActiveFilters, DEFAULT_FILTERS, parseFilters, serializeFilters } from "@/lib/car-filters";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ErrorState } from "@/components/shared/ErrorState";
import { CarFilters } from "./CarFilters";
import { CarGrid, CarGridSkeleton } from "./CarGrid";
import { Pagination } from "./Pagination";
import { SearchBar } from "./SearchBar";

const SORT_OPTIONS: { value: CarSort; label: string }[] = [
  { value: "POPULARITY", label: "Most Popular" },
  { value: "PRICE_ASC", label: "Price: Low to High" },
  { value: "PRICE_DESC", label: "Price: High to Low" },
  { value: "RATING", label: "Top Rated" },
  { value: "NEWEST", label: "Newest First" },
];

export function CarCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const filters = useMemo(() => parseFilters(new URLSearchParams(queryKey)), [queryKey]);
  const activeCount = countActiveFilters(filters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const categories = useApi("categories", (s) => getCategories(s));
  const brands = useApi("brands", (s) => getBrands(s));
  const cars = useApi(`cars${serializeFilters(filters)}`, (s) => getCars(filters, s));

  const navigate = useCallback(
    (next: CarFiltersState) => {
      router.replace(`${pathname}${serializeFilters(next)}`, { scroll: false });
    },
    [router, pathname],
  );

  // Any filter change goes back to the first page.
  const update = useCallback(
    (patch: Partial<CarFiltersState>) => navigate({ ...filters, ...patch, page: 0 }),
    [filters, navigate],
  );
  const onSearch = useCallback((search: string) => update({ search }), [update]);
  const reset = () => navigate({ ...DEFAULT_FILTERS, sort: filters.sort });

  const goToPage = (page: number) => {
    navigate({ ...filters, page });
    document.getElementById("catalog-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const filtersPanel =
    categories.status === "success" && brands.status === "success" ? (
      <CarFilters
        filters={filters}
        categories={categories.data}
        brands={brands.data}
        onChange={update}
        onReset={reset}
        activeCount={activeCount}
      />
    ) : categories.status === "error" || brands.status === "error" ? (
      <p className="text-sm text-ink-muted">Filters are unavailable right now.</p>
    ) : (
      <div className="space-y-4" aria-busy="true">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-5 animate-pulse rounded bg-muted" />
        ))}
      </div>
    );

  return (
    <div className="container-page py-10" id="catalog-top">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <SearchBar value={filters.search} onChange={onSearch} />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-semibold text-navy shadow-sm lg:hidden"
          >
            <SlidersHorizontal className="size-4" />
            Filters
            {activeCount > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-brand text-[0.7rem] text-white">
                {activeCount}
              </span>
            )}
          </button>
          <Select value={filters.sort} onValueChange={(v) => navigate({ ...filters, sort: v as CarSort, page: 0 })}>
            <SelectTrigger
              className="h-12! min-w-52 flex-1 rounded-xl border-border bg-white px-4 text-sm shadow-sm"
              aria-label="Sort cars"
            >
              <span className="text-ink-muted">Sort by:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[270px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 rounded-2xl border border-border bg-white p-6 shadow-card">{filtersPanel}</div>
        </aside>

        <section aria-live="polite" aria-busy={cars.status === "loading"}>
          <div className="mb-5 flex min-h-6 items-center justify-between text-sm text-ink-muted">
            {cars.status === "success" && (
              <p>
                <span className="font-semibold text-navy">{cars.data.totalElements}</span>{" "}
                {cars.data.totalElements === 1 ? "vehicle" : "vehicles"} found
              </p>
            )}
          </div>

          {cars.status === "loading" && <CarGridSkeleton count={6} />}
          {cars.status === "error" && (
            <ErrorState title="We couldn't load the cars" message={cars.error.message} onRetry={cars.retry} />
          )}
          {cars.status === "success" && cars.data.content.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
              <CarFront className="size-10 text-brand" />
              <h3 className="font-heading text-lg font-bold text-navy">No cars match your filters</h3>
              <p className="max-w-sm text-sm text-ink-muted">
                Try widening the price range, choosing another category or clearing your search.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-brand hover:bg-brand-600"
              >
                Reset filters
              </button>
            </div>
          )}
          {cars.status === "success" && cars.data.content.length > 0 && (
            <div className="space-y-10">
              <CarGrid cars={cars.data.content} />
              <Pagination page={cars.data.page} totalPages={cars.data.totalPages} onPageChange={goToPage} />
            </div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button
              type="button"
              aria-label="Close filters"
              className="absolute inset-0 bg-navy/50"
              onClick={() => setMobileFiltersOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-white shadow-2xl"
            >
              <div className="flex-1 overflow-y-auto p-6">{filtersPanel}</div>
              <div className="flex gap-3 border-t border-border p-4">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="flex-1 rounded-xl bg-brand py-3 text-sm font-semibold text-white shadow-brand"
                >
                  Show {cars.status === "success" ? cars.data.totalElements : ""} results
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="grid size-12 place-items-center rounded-xl border border-border"
                  aria-label="Close filters"
                >
                  <X className="size-5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
