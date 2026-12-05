/**
 * Client-side ESTIMATE only, mirroring the backend rule (each started 24h period = 1 day).
 * The authoritative price is always computed by the server when the booking is submitted.
 */
const MINUTES_PER_DAY = 24 * 60;

export function estimateRentalDays(pickup: Date | null, ret: Date | null): number | null {
  if (!pickup || !ret) return null;
  const minutes = Math.floor((ret.getTime() - pickup.getTime()) / 60000);
  if (minutes <= 0) return null;
  return Math.max(1, Math.ceil(minutes / MINUTES_PER_DAY));
}

export function estimateTotal(dailyRate: number, days: number | null): number | null {
  if (days === null) return null;
  return Math.round(dailyRate * days * 100) / 100;
}

/** "2026-12-20" + "10:00" -> Date in local time, or null when incomplete. */
export function combineDateTime(date: string, time: string): Date | null {
  if (!date || !time) return null;
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm);
}

/** Date -> "2026-12-20" in local time. */
export function toDateInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-12-20" + "10:00" -> "2026-12-20T10:00:00" (LocalDateTime for the API). */
export function toApiDateTime(date: string, time: string): string {
  return `${date}T${time}:00`;
}
