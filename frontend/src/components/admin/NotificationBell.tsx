"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlarmClock, Bell, CalendarPlus, CheckCheck, ShieldAlert, Wrench } from "lucide-react";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "@/lib/api/admin";
import type { AdminNotification, NotificationType, NotificationsResponse } from "@/types/admin";
import { cn } from "@/lib/utils";
import { formatInstant } from "./AdminBits";

const POLL_MS = 30_000;

const ICONS: Record<NotificationType, typeof Bell> = {
  BOOKING_CREATED: CalendarPlus,
  PICKUP_REMINDER: AlarmClock,
  LATE_RETURN: AlarmClock,
  INCIDENT_REPORTED: ShieldAlert,
  MAINTENANCE_DUE: Wrench,
};

const ICON_TONE: Record<NotificationType, string> = {
  BOOKING_CREATED: "bg-brand-50 text-brand",
  PICKUP_REMINDER: "bg-violet-100 text-violet-700",
  LATE_RETURN: "bg-red-100 text-red-700",
  INCIDENT_REPORTED: "bg-amber-100 text-amber-700",
  MAINTENANCE_DUE: "bg-slate-100 text-slate-700",
};

function hrefOf(n: AdminNotification) {
  if (n.bookingId) return `/admin/bookings/${n.bookingId}`;
  if (n.carId) return `/admin/cars/${n.carId}`;
  return "/admin";
}

/** Bell with unread count; polls the API every 30 s while the back office is open. */
export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    getNotifications().then(setData, () => {});
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const unread = data?.unread ?? 0;

  const readOne = (n: AdminNotification) => {
    setOpen(false);
    if (!n.read) markNotificationRead(n.id).then(load, () => {});
  };

  const readAll = () => {
    markAllNotificationsRead().then(load, () => {});
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        aria-label={unread ? `Notifications (${unread} unread)` : "Notifications"}
        aria-expanded={open}
        className={cn(
          "relative grid size-10 place-items-center rounded-full transition-colors",
          dark ? "text-white hover:bg-white/10" : "bg-white text-navy shadow-card ring-1 ring-border hover:text-brand",
        )}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.65rem] font-bold text-white ring-2 ring-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-border bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-heading font-bold text-navy">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={readAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                <CheckCheck className="size-4" /> Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
            {!data?.items.length && <li className="px-4 py-10 text-center text-sm text-ink-muted">No notifications yet.</li>}
            {data?.items.map((n) => {
              const Icon = ICONS[n.type];
              return (
                <li key={n.id}>
                  <Link
                    href={hrefOf(n)}
                    onClick={() => readOne(n)}
                    className={cn("flex gap-3 px-4 py-3 hover:bg-surface", !n.read && "bg-brand-50/40")}
                  >
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", ICON_TONE[n.type])}>
                      <Icon className="size-4.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-sm text-navy", !n.read && "font-semibold")}>{n.title}</p>
                      <p className="line-clamp-2 text-xs text-ink-muted">{n.message}</p>
                      <p className="mt-0.5 text-[0.7rem] text-ink-muted">{formatInstant(n.createdAt)}</p>
                    </div>
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" aria-label="Unread" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
