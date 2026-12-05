"use client";

import { useSyncExternalStore } from "react";
import type { AdminSession } from "@/types/admin";

const STORAGE_KEY = "carrental.admin.session";
const CHANGE_EVENT = "carrental:admin-session";

let cache: { raw: string | null; value: AdminSession | null } = { raw: null, value: null };

function isExpired(session: AdminSession) {
  return new Date(session.expiresAt).getTime() <= Date.now();
}

function readSession(): AdminSession | null {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (raw !== cache.raw) {
    let value: AdminSession | null = null;
    try {
      const parsed = raw ? (JSON.parse(raw) as Partial<AdminSession>) : null;
      // Ignore sessions saved in an older format.
      value = parsed?.token && parsed.expiresAt && parsed.user ? (parsed as AdminSession) : null;
    } catch {
      value = null;
    }
    cache = { raw, value };
  }
  return cache.value && !isExpired(cache.value) ? cache.value : null;
}

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  // Re-check periodically so an expired token logs the admin out.
  const timer = window.setInterval(onChange, 30_000);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.clearInterval(timer);
  };
}

export function getAdminSession(): AdminSession | null {
  return typeof window === "undefined" ? null : readSession();
}

export function saveAdminSession(session: AdminSession) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Refreshes the stored profile (name, role) without touching the token. */
export function updateSessionUser(user: AdminSession["user"]) {
  const current = readSession();
  if (current) saveAdminSession({ ...current, user });
}

export function clearAdminSession() {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Current admin session.
 * `undefined` while not yet known (server render / hydration), `null` when logged out.
 */
export function useAdminSession(): AdminSession | null | undefined {
  return useSyncExternalStore<AdminSession | null | undefined>(subscribe, readSession, () => undefined);
}
