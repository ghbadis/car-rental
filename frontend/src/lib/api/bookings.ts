import type { BookingRequest, BookingResponse } from "@/types/booking";
import { apiFetch } from "./client";

export function createBooking(request: BookingRequest) {
  return apiFetch<BookingResponse>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function getBooking(reference: string, signal?: AbortSignal) {
  return apiFetch<BookingResponse>(`/api/bookings/${encodeURIComponent(reference.trim().toUpperCase())}`, {
    signal,
  });
}
