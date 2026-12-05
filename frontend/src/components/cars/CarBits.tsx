import { Star } from "lucide-react";
import type { CarAvailability } from "@/types/car";
import { AVAILABILITY_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

const AVAILABILITY_STYLES: Record<CarAvailability, string> = {
  AVAILABLE: "bg-success text-white",
  UNAVAILABLE: "bg-navy/85 text-white",
  MAINTENANCE: "bg-amber-500 text-white",
};

export function AvailabilityBadge({ value, className }: { value: CarAvailability; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm",
        AVAILABILITY_STYLES[value],
        className,
      )}
    >
      {AVAILABILITY_LABELS[value]}
    </span>
  );
}

export function Rating({ rating, reviews, className }: { rating: number | null; reviews: number; className?: string }) {
  if (rating === null || reviews === 0) {
    return <span className={cn("text-sm text-ink-muted", className)}>No reviews yet</span>;
  }
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-4 fill-brand text-brand" aria-hidden="true" />
      <span className="font-semibold text-brand">{rating.toFixed(1)}</span>
      <span className="text-ink-muted">({reviews} reviews)</span>
    </span>
  );
}
