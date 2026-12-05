"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateBookingStatus } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { BOOKING_STATUS_LABELS } from "@/lib/format";
import type { AdminBooking } from "@/types/admin";
import type { BookingStatus } from "@/types/booking";

/** Status changes the back office may apply, per current status (mirrors the API rules). */
export const NEXT_STATUSES: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  // Handover (IN_PROGRESS) and return (COMPLETED) go through their own forms (mileage, contract).
  CONFIRMED: ["CANCELLED"],
  IN_PROGRESS: [],
  CANCELLED: [],
  COMPLETED: [],
};

export const ACTION_LABELS: Partial<Record<BookingStatus, string>> = {
  CONFIRMED: "Confirm",
  CANCELLED: "Cancel",
};

export function useBookingStatusAction(onUpdated: (booking: AdminBooking) => void) {
  const [busyId, setBusyId] = useState<number | null>(null);

  const change = async (booking: AdminBooking, status: BookingStatus) => {
    if (status === "CANCELLED" && !window.confirm(`Cancel reservation ${booking.reference}? This cannot be undone.`)) {
      return;
    }
    setBusyId(booking.id);
    try {
      const updated = await updateBookingStatus(booking.id, status);
      toast.success(`${updated.reference} is now ${BOOKING_STATUS_LABELS[updated.status].toLowerCase()}.`);
      onUpdated(updated);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not update the reservation.");
    } finally {
      setBusyId(null);
    }
  };

  return { busyId, change };
}
