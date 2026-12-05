import type { CarAvailability, FuelType, Transmission } from "@/types/car";
import type { BookingStatus } from "@/types/booking";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return currency.format(value);
}

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  AUTOMATIC: "Automatic",
  MANUAL: "Manual",
};

export const FUEL_LABELS: Record<FuelType, string> = {
  PETROL: "Petrol",
  DIESEL: "Diesel",
  HYBRID: "Hybrid",
  ELECTRIC: "Electric",
};

export const AVAILABILITY_LABELS: Record<CarAvailability, string> = {
  AVAILABLE: "Available",
  UNAVAILABLE: "Unavailable",
  MAINTENANCE: "Maintenance",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  IN_PROGRESS: "In progress",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

/** Parses a server LocalDateTime ("2026-12-20T10:00:00") as local time. */
export function parseLocalDateTime(value: string): Date {
  const [d, t = "00:00"] = value.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  return new Date(y, m - 1, day, hh, mm);
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? parseLocalDateTime(value) : value;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function carTitle(car: { brand: { name: string }; model: string }): string {
  return `${car.brand.name} ${car.model}`;
}
