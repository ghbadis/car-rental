"use client";

import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { changeOwnPassword } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { saveAdminSession, useAdminSession } from "@/lib/admin/session";
import { AdminPageTitle } from "./AdminBits";

const field =
  "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm text-navy outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 aria-invalid:border-destructive";

export function AdminAccount() {
  const session = useAdminSession();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!current) errs.currentPassword = "Current password is required";
    if (next.length < 8) errs.newPassword = "At least 8 characters";
    else if (next !== confirm) errs.confirm = "The passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      // The server returns a fresh session: the old token stops working.
      saveAdminSession(await changeOwnPassword(current, next));
      setCurrent("");
      setNext("");
      setConfirm("");
      toast.success("Your password has been changed.");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else toast.error(err instanceof ApiError ? err.message : "Could not change the password.");
    } finally {
      setSubmitting(false);
    }
  };

  const err = (key: string) =>
    errors[key] && <p className="mt-1 text-xs font-medium text-destructive">{errors[key]}</p>;

  return (
    <>
      <AdminPageTitle
        title="My account"
        subtitle={session ? `${session.user.fullName} · @${session.user.username}` : undefined}
      />
      <form
        onSubmit={submit}
        noValidate
        className="max-w-lg space-y-4 rounded-2xl border border-border bg-white p-6 shadow-card"
      >
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <KeyRound className="size-5 text-brand" /> Change password
        </h2>
        <div>
          <label htmlFor="currentPassword" className="mb-1.5 block text-sm font-semibold text-navy">
            Current password
          </label>
          <input id="currentPassword" type="password" value={current} onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password" aria-invalid={!!errors.currentPassword} className={field} />
          {err("currentPassword")}
        </div>
        <div>
          <label htmlFor="newPassword" className="mb-1.5 block text-sm font-semibold text-navy">
            New password
          </label>
          <input id="newPassword" type="password" value={next} onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password" maxLength={100} aria-invalid={!!errors.newPassword} className={field} />
          {err("newPassword")}
        </div>
        <div>
          <label htmlFor="confirm" className="mb-1.5 block text-sm font-semibold text-navy">
            Confirm new password
          </label>
          <input id="confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password" maxLength={100} aria-invalid={!!errors.confirm} className={field} />
          {err("confirm")}
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand hover:bg-brand-600 disabled:opacity-60"
        >
          {submitting && <Loader2 className="size-4 animate-spin" />}
          Update password
        </button>
      </form>
    </>
  );
}
