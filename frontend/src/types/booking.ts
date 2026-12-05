import type { CarSummary } from "./car";

/** IN_PROGRESS: the vehicle has been handed over to the customer. */
export type BookingStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

/** Payload sent to POST /api/bookings. Prices are never sent: the server computes them. */
export interface BookingRequest {
  carId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idDocumentNumber?: string;
  /** Local date-time, ISO format without timezone: 2026-12-20T10:00 */
  pickupAt: string;
  returnAt: string;
  pickupLocation: string;
  returnLocation: string;
  /** Honeypot - must stay empty. */
  website?: string;
}

export interface BookingResponse {
  reference: string;
  status: BookingStatus;
  customer: {
    firstName: string;
    lastName: string;
    maskedEmail: string;
    maskedPhone: string;
  };
  car: CarSummary;
  pickupAt: string;
  returnAt: string;
  pickupLocation: string;
  returnLocation: string;
  rentalDays: number;
  dailyRate: number;
  totalPrice: number;
  createdAt: string;
}
