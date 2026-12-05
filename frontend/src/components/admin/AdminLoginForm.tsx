"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { adminLogin } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { saveAdminSession, useAdminSession } from "@/lib/admin/session";

/** Only same-site admin paths are accepted as redirect targets. */
function safeNext(value: string | null) {
  return value && value.startsWith("/admin") && !value.startsWith("//") && !value.startsWith("/admin/login")
    ? value
    : "/admin";
}

export function AdminLoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const session = useAdminSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Already signed in -> go straight to the back office.
  useEffect(() => {
    if (session) router.replace(next);
  }, [session, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      saveAdminSession(await adminLogin(username.trim(), password));
      router.replace(next);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to sign in. Please try again.");
      setPassword("");
      setSubmitting(false);
    }
  };

  const field =
    "h-12 w-full rounded-xl border border-input bg-white pr-4 pl-11 text-navy outline-none placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand/15";

  return (
    <div className="w-full max-w-md">
      <div className="rounded-3xl border border-border bg-white p-8 shadow-card sm:p-10">
        <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand">
          <ShieldCheck className="size-7" />
        </span>
        <h1 className="font-heading text-2xl font-extrabold text-navy">
          Car<span className="text-brand">Rental</span> Admin
        </h1>
        <p className="mt-1 mb-7 text-sm text-ink-muted">Sign in to manage reservations and the fleet.</p>

        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="username" className="text-sm font-semibold text-navy">
              Username
            </label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-ink-muted" />
              <input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                maxLength={60}
                className={field}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-semibold text-navy">
              Password
            </label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-ink-muted" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                maxLength={200}
                className={`${field} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-muted hover:text-navy"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-destructive">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white shadow-brand transition hover:bg-brand-600 disabled:opacity-60"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
      <Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-navy">
        <ArrowLeft className="size-4" />
        Back to website
      </Link>
    </div>
  );
}
