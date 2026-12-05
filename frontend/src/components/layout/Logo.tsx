import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" aria-label="CarRental – home" className={cn("group inline-flex flex-col leading-none", className)}>
      <svg viewBox="0 0 120 22" className="ml-3 -mb-1 h-4 w-24 text-brand" aria-hidden="true">
        <path
          d="M4 19c8-1 14-4 22-9 9-5 19-8 33-8 15 0 25 3 35 8 6 3 12 5 22 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M44 9c6-3 15-4 25-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="font-heading text-[1.65rem] font-extrabold tracking-tight">
        <span className={inverted ? "text-white" : "text-navy"}>Car</span>
        <span className="text-brand">Rental</span>
      </span>
    </Link>
  );
}
