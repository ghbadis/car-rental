import type { CarFiltersState, CarSort, FuelType, Transmission } from "@/types/car";

const SORTS: CarSort[] = ["POPULARITY", "PRICE_ASC", "PRICE_DESC", "RATING", "NEWEST"];
const FUELS: FuelType[] = ["PETROL", "DIESEL", "HYBRID", "ELECTRIC"];
const TRANSMISSIONS: Transmission[] = ["AUTOMATIC", "MANUAL"];

export const DEFAULT_FILTERS: CarFiltersState = {
  search: "",
  category: "",
  brands: [],
  transmission: "",
  fuelTypes: [],
  minPrice: null,
  maxPrice: null,
  availableOnly: false,
  sort: "POPULARITY",
  page: 0,
};

function toNumber(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** URL query -> filter state. Unknown/invalid values are ignored. */
export function parseFilters(params: URLSearchParams): CarFiltersState {
  const sort = params.get("sort")?.toUpperCase() as CarSort | undefined;
  const transmission = params.get("transmission")?.toUpperCase() as Transmission | undefined;
  const page = Number(params.get("page"));
  return {
    search: (params.get("search") ?? "").slice(0, 80),
    category: params.get("category") ?? "",
    brands: params.getAll("brand").filter(Boolean),
    transmission: transmission && TRANSMISSIONS.includes(transmission) ? transmission : "",
    fuelTypes: params
      .getAll("fuelType")
      .map((f) => f.toUpperCase() as FuelType)
      .filter((f) => FUELS.includes(f)),
    minPrice: toNumber(params.get("minPrice")),
    maxPrice: toNumber(params.get("maxPrice")),
    availableOnly: params.get("availability") === "AVAILABLE",
    sort: sort && SORTS.includes(sort) ? sort : "POPULARITY",
    // URL pages are 1-based for humans; the API is 0-based.
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  };
}

/** Filter state -> URL query string (without defaults, to keep URLs clean). */
export function serializeFilters(f: CarFiltersState): string {
  const p = new URLSearchParams();
  if (f.search.trim()) p.set("search", f.search.trim());
  if (f.category) p.set("category", f.category);
  f.brands.forEach((b) => p.append("brand", b));
  if (f.transmission) p.set("transmission", f.transmission);
  f.fuelTypes.forEach((t) => p.append("fuelType", t));
  if (f.minPrice !== null) p.set("minPrice", String(f.minPrice));
  if (f.maxPrice !== null) p.set("maxPrice", String(f.maxPrice));
  if (f.availableOnly) p.set("availability", "AVAILABLE");
  if (f.sort !== "POPULARITY") p.set("sort", f.sort);
  if (f.page > 0) p.set("page", String(f.page + 1));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function countActiveFilters(f: CarFiltersState): number {
  return (
    (f.search.trim() ? 1 : 0) +
    (f.category ? 1 : 0) +
    f.brands.length +
    (f.transmission ? 1 : 0) +
    f.fuelTypes.length +
    (f.minPrice !== null || f.maxPrice !== null ? 1 : 0) +
    (f.availableOnly ? 1 : 0)
  );
}
