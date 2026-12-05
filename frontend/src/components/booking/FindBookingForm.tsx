"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";

const REFERENCE_RE = /^CR-[2-9A-HJKMNP-Z]{8}$/;

export function FindBookingForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let ref = value.trim().toUpperCase().replace(/\s+/g, "");
    if (/^[2-9A-HJKMNP-Z]{8}$/.test(ref)) ref = `CR-${ref}`;
    if (!REFERENCE_RE.test(ref)) {
      setError("Please enter a valid reference, e.g. CR-7K2M9QXA");
      return;
    }
    setError("");
    router.push(`/booking/confirmation/${ref}`);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <label htmlFor="reference" className="text-sm font-semibold text-navy">
        Booking reference
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted" />
          <input
            id="reference"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="CR-XXXXXXXX"
            autoComplete="off"
            spellCheck={false}
            maxLength={14}
            aria-invalid={!!error}
            aria-describedby={error ? "reference-error" : undefined}
            className="h-13 w-full rounded-xl border border-input bg-white pr-4 pl-12 font-mono text-lg tracking-wider text-navy uppercase outline-none placeholder:font-sans placeholder:tracking-normal placeholder:normal-case focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </div>
        <button
          type="submit"
          className="inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-brand px-6 font-semibold text-white shadow-brand hover:bg-brand-600"
        >
          Find booking
          <ArrowRight className="size-4" />
        </button>
      </div>
      {error && (
        <p id="reference-error" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
