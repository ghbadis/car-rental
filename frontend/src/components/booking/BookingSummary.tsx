import { CalendarClock, Cog, Fuel, Info, MapPin, Users } from "lucide-react";
import type { CarSummary } from "@/types/car";
import { carTitle, formatDateTime, formatPrice, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/format";
import { CarImage } from "@/components/shared/CarImage";

interface Props {
  car: CarSummary;
  pickup: Date | null;
  ret: Date | null;
  pickupLocation: string;
  returnLocation: string;
  days: number | null;
  total: number | null;
}

export function BookingSummary({ car, pickup, ret, pickupLocation, returnLocation, days, total }: Props) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-card-hover">
      <div className="relative aspect-[16/10] bg-surface">
        <CarImage src={car.mainImageUrl} alt={carTitle(car)} sizes="(max-width: 1024px) 100vw, 400px" className="object-cover" />
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy shadow-sm">
          {car.category.name}
        </span>
      </div>
      <div className="p-6">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">Your selected car</p>
        <h2 className="mt-1 font-heading text-2xl font-extrabold text-navy">{carTitle(car)}</h2>
        <p className="text-sm text-ink-muted">
          {car.trimLevel ? `${car.trimLevel} · ` : ""}
          {car.year}
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-navy/80">
          <li className="flex items-center gap-1.5">
            <Users className="size-4 text-ink-muted" /> {car.seats} Seats
          </li>
          <li className="flex items-center gap-1.5">
            <Cog className="size-4 text-ink-muted" /> {TRANSMISSION_LABELS[car.transmission]}
          </li>
          <li className="flex items-center gap-1.5">
            <Fuel className="size-4 text-ink-muted" /> {FUEL_LABELS[car.fuelType]}
          </li>
        </ul>

        <div className="mt-6 space-y-4 border-t border-border pt-5 text-sm">
          <SummaryRow icon={CalendarClock} label="Pickup" value={pickup ? formatDateTime(pickup) : "—"} sub={pickupLocation} />
          <SummaryRow icon={CalendarClock} label="Return" value={ret ? formatDateTime(ret) : "—"} sub={returnLocation} />
        </div>

        <dl className="mt-6 space-y-2.5 rounded-2xl bg-surface p-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-muted">Daily rate</dt>
            <dd className="font-semibold text-navy">{formatPrice(car.pricePerDay)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-muted">Rental duration</dt>
            <dd className="font-semibold text-navy">{days ? `${days} ${days === 1 ? "day" : "days"}` : "—"}</dd>
          </div>
          <div className="flex items-end justify-between border-t border-border pt-3">
            <dt className="font-semibold text-navy">Estimated total</dt>
            <dd className="font-heading text-2xl font-extrabold text-brand">{total !== null ? formatPrice(total) : "—"}</dd>
          </div>
        </dl>
        <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-muted">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Each started 24-hour period counts as one day. The final price is calculated by our system when you submit. No
          payment is taken now.
        </p>
      </div>
    </div>
  );
}

function SummaryRow({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
        <Icon className="size-4.5" />
      </span>
      <div>
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="font-semibold text-navy">{value}</p>
        {sub && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
            <MapPin className="size-3" /> {sub}
          </p>
        )}
      </div>
    </div>
  );
}
