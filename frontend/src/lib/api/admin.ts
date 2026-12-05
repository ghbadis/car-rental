import type { BookingStatus } from "@/types/booking";
import type { CarAvailability, PageResponse } from "@/types/car";
import type {
  AdminBooking,
  AdminCar,
  AdminDashboard,
  AdminSession,
  Billing,
  CarForm,
  CarHistory,
  CarUpdate,
  Contract,
  CreateStaff,
  CustomerDetail,
  Customer,
  Incident,
  IncidentInput,
  IncidentStatus,
  IncidentType,
  IncidentUpdate,
  Maintenance,
  MaintenanceInput,
  MaintenanceStatus,
  MaintenanceUpdate,
  NotificationsResponse,
  Payment,
  PaymentInput,
  PaymentKind,
  Report,
  StaffMember,
  StatusChange,
  UpdateStaff,
} from "@/types/admin";
import { clearAdminSession, getAdminSession } from "@/lib/admin/session";
import { API_BASE_URL, ApiError, apiFetch, buildQuery } from "./client";

const EXPIRED = "Your session has expired. Please sign in again.";

function bearer(): string {
  const session = getAdminSession();
  if (!session) {
    clearAdminSession();
    throw new ApiError(401, EXPIRED);
  }
  return `Bearer ${session.token}`;
}

/** Calls an /api/admin endpoint with the stored bearer token; a 401 ends the session. */
async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await apiFetch<T>(`/api/admin${path}`, {
      ...init,
      headers: { ...init?.headers, Authorization: bearer() },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      clearAdminSession();
      throw new ApiError(401, EXPIRED);
    }
    if (err instanceof ApiError && err.status === 403) {
      throw new ApiError(403, "You do not have permission to do this.");
    }
    throw err;
  }
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

/** Downloads a PDF (or any file) from the admin API and saves it in the browser. */
export async function downloadAdminFile(path: string, fallbackName: string) {
  const res = await fetch(`${API_BASE_URL}/api/admin${path}`, { headers: { Authorization: bearer() } });
  if (res.status === 401) {
    clearAdminSession();
    throw new ApiError(401, EXPIRED);
  }
  if (!res.ok) {
    let message = "Could not download the file.";
    try {
      message = ((await res.json()) as { message?: string }).message ?? message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, message);
  }
  const name = /filename="?([^";]+)"?/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---------------------------------------------------------------- auth & staff

export function adminLogin(username: string, password: string) {
  return apiFetch<AdminSession>("/api/admin/auth/login", json("POST", { username, password }));
}

export function getMe(signal?: AbortSignal) {
  return adminFetch<StaffMember>("/auth/me", { signal });
}

/** Returns a new session: the password change ends all previous ones. */
export function changeOwnPassword(currentPassword: string, newPassword: string) {
  return adminFetch<AdminSession>("/auth/password", json("PUT", { currentPassword, newPassword }));
}

export function getStaff(signal?: AbortSignal) {
  return adminFetch<StaffMember[]>("/users", { signal });
}

export function createStaff(member: CreateStaff) {
  return adminFetch<StaffMember>("/users", json("POST", member));
}

export function updateStaff(id: number, update: UpdateStaff) {
  return adminFetch<StaffMember>(`/users/${id}`, json("PATCH", update));
}

// ---------------------------------------------------------------- dashboard & bookings

export function getDashboard(signal?: AbortSignal) {
  return adminFetch<AdminDashboard>("/dashboard", { signal });
}

export interface AdminBookingQuery {
  status?: BookingStatus;
  search?: string;
  late?: boolean;
  carId?: number;
  page?: number;
  size?: number;
}

export function getAdminBookings(q: AdminBookingQuery, signal?: AbortSignal) {
  return adminFetch<PageResponse<AdminBooking>>(`/bookings${buildQuery({ ...q })}`, { signal });
}

export function getAdminBooking(id: number | string, signal?: AbortSignal) {
  return adminFetch<AdminBooking>(`/bookings/${encodeURIComponent(String(id))}`, { signal });
}

export function getBookingHistory(id: number | string, signal?: AbortSignal) {
  return adminFetch<StatusChange[]>(`/bookings/${encodeURIComponent(String(id))}/history`, { signal });
}

export function updateBookingStatus(id: number, status: BookingStatus) {
  return adminFetch<AdminBooking>(`/bookings/${id}/status`, json("PATCH", { status }));
}

export function pickupBooking(id: number, startMileage: number) {
  return adminFetch<AdminBooking>(`/bookings/${id}/pickup`, json("POST", { startMileage }));
}

export function returnBooking(id: number, endMileage: number) {
  return adminFetch<AdminBooking>(`/bookings/${id}/return`, json("POST", { endMileage }));
}

export function getBilling(id: number | string, signal?: AbortSignal) {
  return adminFetch<Billing>(`/bookings/${encodeURIComponent(String(id))}/billing`, { signal });
}

export function recordPayment(bookingId: number, payment: PaymentInput) {
  return adminFetch<Billing>(`/bookings/${bookingId}/payments`, json("POST", payment));
}

export function deletePayment(paymentId: number) {
  return adminFetch<Billing>(`/payments/${paymentId}`, { method: "DELETE" });
}

export function downloadContract(bookingId: number) {
  return downloadAdminFile(`/bookings/${bookingId}/contract.pdf`, "contract.pdf");
}

export function downloadInvoice(bookingId: number) {
  return downloadAdminFile(`/bookings/${bookingId}/invoice.pdf`, "invoice.pdf");
}

// ---------------------------------------------------------------- cars

export interface AdminCarQuery {
  search?: string;
  availability?: CarAvailability;
  page?: number;
  size?: number;
}

export function getAdminCars(q: AdminCarQuery, signal?: AbortSignal) {
  return adminFetch<PageResponse<AdminCar>>(`/cars${buildQuery({ ...q })}`, { signal });
}

export function getAdminCar(id: number | string, signal?: AbortSignal) {
  return adminFetch<AdminCar>(`/cars/${encodeURIComponent(String(id))}`, { signal });
}

export function createCar(form: CarForm) {
  return adminFetch<AdminCar>("/cars", json("POST", form));
}

export function saveCar(id: number, form: CarForm) {
  return adminFetch<AdminCar>(`/cars/${id}`, json("PUT", form));
}

export function updateCar(id: number, update: CarUpdate) {
  return adminFetch<AdminCar>(`/cars/${id}`, json("PATCH", update));
}

export function deleteCar(id: number) {
  return adminFetch<{ deleted: boolean; archived: boolean }>(`/cars/${id}`, { method: "DELETE" });
}

export function uploadCarPhotos(id: number, files: File[]) {
  const body = new FormData();
  files.forEach((f) => body.append("files", f));
  return adminFetch<AdminCar>(`/cars/${id}/photos`, { method: "POST", body });
}

export function reorderCarPhotos(id: number, images: string[]) {
  return adminFetch<AdminCar>(`/cars/${id}/photos`, json("PUT", { images }));
}

export function deleteCarPhoto(id: number, url: string) {
  return adminFetch<AdminCar>(`/cars/${id}/photos${buildQuery({ url })}`, { method: "DELETE" });
}

export function getCarHistory(id: number | string, signal?: AbortSignal) {
  return adminFetch<CarHistory>(`/cars/${encodeURIComponent(String(id))}/history`, { signal });
}

// ---------------------------------------------------------------- operations

export function getContracts(q: { search?: string; page?: number; size?: number }, signal?: AbortSignal) {
  return adminFetch<PageResponse<Contract>>(`/contracts${buildQuery({ ...q })}`, { signal });
}

export function getPayments(
  q: { kind?: PaymentKind; from?: string; to?: string; page?: number; size?: number },
  signal?: AbortSignal,
) {
  return adminFetch<PageResponse<Payment>>(`/payments${buildQuery({ ...q })}`, { signal });
}

export function getIncidents(
  q: { status?: IncidentStatus; type?: IncidentType; carId?: number; page?: number; size?: number },
  signal?: AbortSignal,
) {
  return adminFetch<PageResponse<Incident>>(`/incidents${buildQuery({ ...q })}`, { signal });
}

export function createIncident(input: IncidentInput) {
  return adminFetch<Incident>("/incidents", json("POST", input));
}

export function updateIncident(id: number, update: IncidentUpdate) {
  return adminFetch<Incident>(`/incidents/${id}`, json("PATCH", update));
}

export function getMaintenance(
  q: { status?: MaintenanceStatus; carId?: number; page?: number; size?: number },
  signal?: AbortSignal,
) {
  return adminFetch<PageResponse<Maintenance>>(`/maintenance${buildQuery({ ...q })}`, { signal });
}

export function createMaintenance(input: MaintenanceInput) {
  return adminFetch<Maintenance>("/maintenance", json("POST", input));
}

export function updateMaintenance(id: number, update: MaintenanceUpdate) {
  return adminFetch<Maintenance>(`/maintenance/${id}`, json("PATCH", update));
}

export function getCustomers(q: { search?: string; page?: number; size?: number }, signal?: AbortSignal) {
  return adminFetch<PageResponse<Customer>>(`/customers${buildQuery({ ...q })}`, { signal });
}

export function getCustomer(email: string, signal?: AbortSignal) {
  return adminFetch<CustomerDetail>(`/customers/detail${buildQuery({ email })}`, { signal });
}

export function getNotifications(signal?: AbortSignal) {
  return adminFetch<NotificationsResponse>("/notifications", { signal });
}

export function markNotificationRead(id: number) {
  return adminFetch<void>(`/notifications/${id}/read`, { method: "POST" });
}

export function markAllNotificationsRead() {
  return adminFetch<void>("/notifications/read-all", { method: "POST" });
}

export function getReport(q: { from?: string; to?: string }, signal?: AbortSignal) {
  return adminFetch<Report>(`/reports${buildQuery({ ...q })}`, { signal });
}
