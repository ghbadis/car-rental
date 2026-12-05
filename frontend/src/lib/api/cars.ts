import type { BookedPeriod, Brand, CarDetail, CarFiltersState, CarSummary, Category, PageResponse } from "@/types/car";
import { apiFetch, buildQuery } from "./client";

export const CARS_PAGE_SIZE = 9;

export function getCars(filters: CarFiltersState, signal?: AbortSignal) {
  const query = buildQuery({
    search: filters.search.trim(),
    category: filters.category,
    brand: filters.brands,
    transmission: filters.transmission,
    fuelType: filters.fuelTypes,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    availability: filters.availableOnly ? "AVAILABLE" : undefined,
    sort: filters.sort,
    page: filters.page,
    size: CARS_PAGE_SIZE,
  });
  return apiFetch<PageResponse<CarSummary>>(`/api/cars${query}`, { signal });
}

export function getFeaturedCars(signal?: AbortSignal) {
  return apiFetch<CarSummary[]>("/api/cars/featured", { signal });
}

export function getCar(id: number | string, signal?: AbortSignal) {
  return apiFetch<CarDetail>(`/api/cars/${encodeURIComponent(String(id))}`, { signal });
}

export function getCategories(signal?: AbortSignal) {
  return apiFetch<Category[]>("/api/categories", { signal });
}

export function getBrands(signal?: AbortSignal) {
  return apiFetch<Brand[]>("/api/brands", { signal });
}

/** Upcoming periods during which the car is already reserved or rented. */
export function getBookedPeriods(carId: number, signal?: AbortSignal) {
  return apiFetch<BookedPeriod[]>(`/api/cars/${carId}/booked-periods`, { signal });
}
