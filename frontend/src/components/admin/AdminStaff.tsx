"use client";

import { useState } from "react";
import { KeyRound, Loader2, ShieldCheck, UserPlus, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { createStaff, getStaff, updateStaff } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/client";
import { useAdminSession } from "@/lib/admin/session";
import { useApi } from "@/hooks/use-api";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { StaffMember, StaffRole, UpdateStaff } from "@/types/admin";
import { cn } from "@/lib/utils";
import { AdminPageTitle, formatInstant } from "./AdminBits";

const ROLE_LABELS: Record<StaffRole, string> = { ADMIN: "Administrator", EMPLOYEE: "Employee" };
const USERNAME_RE = /^[A-Za-z0-9._-]{3,40}$/;

const field =
  "h-11 w-full rounded-xl border border-input bg-white px-3 text-sm text-navy outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 aria-invalid:border-destructive";

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof ApiError) {
    const first = Object.values(err.fieldErrors)[0];
    return first ?? err.message;
  }
  return fallback;
}

function CreateStaffForm({ onCreated, onClose }: { onCreated: (m: StaffMember) => void; onClose: () => void }) {
  const [form, setForm] = useState({ fullName: "", username: "", password: "", role: "EMPLOYEE" as StaffRole });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.fullName.trim()) errs.fullName = "Full name is required";
    if (!USERNAME_RE.test(form.username.trim())) errs.username = "3-40 characters: letters, digits, . _ -";
    if (form.password.length < 8) errs.password = "At least 8 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const created = await createStaff({ ...form, fullName: form.fullName.trim(), username: form.username.trim() });
      toast.success(`Account created for ${created.fullName}. Share the username and password with them.`);
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      else toast.error(errorMessage(err, "Could not create the account."));
    } finally {
      setSubmitting(false);
    }
  };

  const err = (key: string) =>
    errors[key] && <p className="mt-1 text-xs font-medium text-destructive">{errors[key]}</p>;

  return (
    <form onSubmit={submit} noValidate className="mb-6 rounded-2xl border border-border bg-white p-6 shadow-card">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <UserPlus className="size-5 text-brand" /> New staff account
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 place-items-center rounded-lg text-ink-muted hover:bg-surface"
          aria-label="Close"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-navy">
            Full name
          </label>
          <input id="fullName" value={form.fullName} onChange={set("fullName")} maxLength={100}
            aria-invalid={!!errors.fullName} className={field} autoFocus />
          {err("fullName")}
        </div>
        <div>
          <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-navy">
            Username
          </label>
          <input id="username" value={form.username} onChange={set("username")} maxLength={40}
            autoComplete="off" spellCheck={false} aria-invalid={!!errors.username} className={field} />
          {err("username")}
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-navy">
            Initial password
          </label>
          <input id="password" type="text" value={form.password} onChange={set("password")} maxLength={100}
            autoComplete="new-password" aria-invalid={!!errors.password} className={field} />
          {err("password")}
        </div>
        <div>
          <label htmlFor="role" className="mb-1.5 block text-sm font-semibold text-navy">
            Role
          </label>
          <select id="role" value={form.role} onChange={set("role")} className={field}>
            <option value="EMPLOYEE">Employee</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </div>
      </div>
      <p className="mt-4 text-xs text-ink-muted">
        Employees manage reservations and cars. Administrators can also manage staff accounts. The employee can
        change this password from <span className="font-semibold">My account</span>.
      </p>
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand hover:bg-brand-600 disabled:opacity-60"
      >
        {submitting && <Loader2 className="size-4 animate-spin" />}
        Create account
      </button>
    </form>
  );
}

export function AdminStaff() {
  const session = useAdminSession();
  const result = useApi("admin:staff", getStaff);
  const [overrides, setOverrides] = useState<Record<number, StaffMember>>({});
  const [created, setCreated] = useState<StaffMember[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  if (session && session.user.role !== "ADMIN") {
    return <ErrorState title="Administrators only" message="You do not have permission to manage staff accounts." />;
  }
  if (result.status === "loading") return <Skeleton className="h-96 rounded-2xl" />;
  if (result.status === "error") return <ErrorState message={result.error.message} onRetry={result.retry} />;

  const myId = session?.user.id;
  const members = [...created, ...result.data].map((m) => overrides[m.id] ?? m);

  const save = async (member: StaffMember, change: UpdateStaff, message: string) => {
    setBusyId(member.id);
    try {
      const updated = await updateStaff(member.id, change);
      setOverrides((o) => ({ ...o, [updated.id]: updated }));
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update the account."));
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = (member: StaffMember) => {
    const password = window.prompt(`New password for ${member.fullName} (at least 8 characters):`);
    if (password === null) return;
    if (password.length < 8) {
      toast.error("The password must be at least 8 characters.");
      return;
    }
    save(member, { password }, `Password reset for ${member.fullName}. Their open sessions were signed out.`);
  };

  return (
    <>
      <AdminPageTitle title="Staff" subtitle="Accounts of the administrators and employees who use the back office.">
        {!showForm && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white shadow-brand hover:bg-brand-600"
          >
            <UserPlus className="size-4.5" /> Add staff member
          </button>
        )}
      </AdminPageTitle>

      {showForm && (
        <CreateStaffForm
          onClose={() => setShowForm(false)}
          onCreated={(m) => {
            setCreated((c) => [m, ...c]);
            setShowForm(false);
          }}
        />
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-white shadow-card">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="border-b border-border bg-surface/60 text-xs font-bold tracking-wide text-ink-muted uppercase">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Last sign-in</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {members.map((m) => {
              const self = m.id === myId;
              const busy = busyId === m.id;
              return (
                <tr key={m.id} className={cn("hover:bg-surface/60", !m.active && "opacity-60")}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand">
                        {m.role === "ADMIN" ? <ShieldCheck className="size-4.5" /> : <UserRound className="size-4.5" />}
                      </span>
                      <div>
                        <p className="font-semibold text-navy">
                          {m.fullName} {self && <span className="text-xs font-normal text-ink-muted">(you)</span>}
                        </p>
                        <p className="text-xs text-ink-muted">@{m.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={m.role}
                      disabled={self || busy}
                      onChange={(e) => {
                        const role = e.target.value as StaffRole;
                        save(m, { role }, `${m.fullName} is now ${ROLE_LABELS[role].toLowerCase()}.`);
                      }}
                      aria-label={`Role of ${m.fullName}`}
                      className="h-9 rounded-lg border border-input bg-white px-2 text-sm text-navy outline-none focus:border-brand disabled:opacity-60"
                    >
                      <option value="EMPLOYEE">Employee</option>
                      <option value="ADMIN">Administrator</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset",
                        m.active ? "bg-green-100 text-green-800 ring-green-200" : "bg-slate-100 text-slate-600 ring-slate-200",
                      )}
                    >
                      {m.active ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-ink-muted">
                    {m.lastLoginAt ? formatInstant(m.lastLoginAt) : "Never"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {busy && <Loader2 className="size-4 animate-spin text-ink-muted" />}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => resetPassword(m)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-navy ring-1 ring-border hover:bg-surface disabled:opacity-50"
                      >
                        <KeyRound className="size-3.5" /> Reset password
                      </button>
                      {!self && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            if (m.active && !window.confirm(`Deactivate ${m.fullName}? They will be signed out immediately.`)) return;
                            save(
                              m,
                              { active: !m.active },
                              m.active ? `${m.fullName} has been deactivated.` : `${m.fullName} has been reactivated.`,
                            );
                          }}
                          className={cn(
                            "h-9 rounded-lg px-3 text-xs font-semibold disabled:opacity-50",
                            m.active ? "text-red-700 ring-1 ring-red-200 hover:bg-red-50" : "bg-navy text-white hover:bg-navy-700",
                          )}
                        >
                          {m.active ? "Deactivate" : "Reactivate"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-ink-muted">
        Accounts are never deleted, so the history of who handled each reservation is kept. Deactivate an account
        instead.
      </p>
    </>
  );
}
