"use client";

import { useState } from "react";
import { Filter, RotateCcw } from "lucide-react";
import type { Brand, CarFiltersState, Category, FuelType, Transmission } from "@/types/car";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { FUEL_LABELS, formatPrice } from "@/lib/format";
import { PRICE_RANGE } from "@/lib/constants";

const FUELS: FuelType[] = ["PETROL", "DIESEL", "HYBRID", "ELECTRIC"];

interface Props {
  filters: CarFiltersState;
  categories: Category[];
  brands: Brand[];
  onChange: (patch: Partial<CarFiltersState>) => void;
  onReset: () => void;
  activeCount: number;
}

export function CarFilters({ filters, categories, brands, onChange, onReset, activeCount }: Props) {
  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-navy">
          <Filter className="size-5" />
          Filters
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-brand text-[0.7rem] text-white">
              {activeCount}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={onReset}
          disabled={activeCount === 0}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-700 disabled:cursor-not-allowed disabled:text-ink-muted/60"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </button>
      </div>

      <FilterGroup title="Car Category">
        <RadioGroup
          value={filters.category || "all"}
          onValueChange={(v) => onChange({ category: v === "all" ? "" : v })}
          className="gap-2.5"
        >
          <RadioOption id="cat-all" value="all" label="All Cars" />
          {categories.map((c) => (
            <RadioOption key={c.slug} id={`cat-${c.slug}`} value={c.slug} label={c.name} />
          ))}
        </RadioGroup>
      </FilterGroup>

      <FilterGroup title="Brand">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 lg:grid-cols-1">
          {brands.map((b) => (
            <CheckOption
              key={b.slug}
              id={`brand-${b.slug}`}
              label={b.name}
              checked={filters.brands.includes(b.slug)}
              onCheckedChange={() => onChange({ brands: toggle(filters.brands, b.slug) })}
            />
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Transmission">
        <RadioGroup
          value={filters.transmission || "any"}
          onValueChange={(v) => onChange({ transmission: v === "any" ? "" : (v as Transmission) })}
          className="gap-2.5"
        >
          <RadioOption id="tr-any" value="any" label="Any" />
          <RadioOption id="tr-auto" value="AUTOMATIC" label="Automatic" />
          <RadioOption id="tr-manual" value="MANUAL" label="Manual" />
        </RadioGroup>
      </FilterGroup>

      <FilterGroup title="Fuel Type">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          {FUELS.map((f) => (
            <CheckOption
              key={f}
              id={`fuel-${f}`}
              label={FUEL_LABELS[f]}
              checked={filters.fuelTypes.includes(f)}
              onCheckedChange={() => onChange({ fuelTypes: toggle(filters.fuelTypes, f) })}
            />
          ))}
        </div>
      </FilterGroup>

      <PriceFilter
        min={filters.minPrice}
        max={filters.maxPrice}
        onCommit={(minPrice, maxPrice) => onChange({ minPrice, maxPrice })}
      />

      <FilterGroup title="Availability">
        <CheckOption
          id="available-only"
          label="Available cars only"
          checked={filters.availableOnly}
          onCheckedChange={(v) => onChange({ availableOnly: v })}
        />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 text-sm font-bold text-navy">{title}</legend>
      {children}
    </fieldset>
  );
}

function RadioOption({ id, value, label }: { id: string; value: string; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <RadioGroupItem
        id={id}
        value={value}
        className="border-navy/30"
      />
      <Label htmlFor={id} className="cursor-pointer text-sm font-medium text-navy/85">
        {label}
      </Label>
    </div>
  );
}

function CheckOption({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        className="border-navy/30 data-[state=checked]:border-brand data-[state=checked]:bg-brand"
      />
      <Label htmlFor={id} className="cursor-pointer text-sm font-medium text-navy/85">
        {label}
      </Label>
    </div>
  );
}

function PriceFilter({
  min,
  max,
  onCommit,
}: {
  min: number | null;
  max: number | null;
  onCommit: (min: number | null, max: number | null) => void;
}) {
  const current: [number, number] = [min ?? PRICE_RANGE.min, max ?? PRICE_RANGE.max];
  const [range, setRange] = useState<[number, number]>(current);
  const [prev, setPrev] = useState(current.join("-"));
  if (prev !== current.join("-")) {
    setPrev(current.join("-"));
    setRange(current);
  }

  const commit = ([lo, hi]: number[]) => {
    onCommit(lo <= PRICE_RANGE.min ? null : lo, hi >= PRICE_RANGE.max ? null : hi);
  };

  return (
    <FilterGroup title="Price Range (per day)">
      <Slider
        min={PRICE_RANGE.min}
        max={PRICE_RANGE.max}
        step={PRICE_RANGE.step}
        minStepsBetweenThumbs={1}
        value={range}
        onValueChange={(v) => setRange([v[0], v[1]])}
        onValueCommit={commit}
        aria-label="Price range per day"
        className="py-2 [&_[data-slot=slider-range]]:bg-brand [&_[data-slot=slider-thumb]]:size-4 [&_[data-slot=slider-thumb]]:border-2 [&_[data-slot=slider-thumb]]:border-brand [&_[data-slot=slider-track]]:h-1.5"
      />
      <p className="text-center text-sm font-medium text-navy/80">
        {formatPrice(range[0])} – {formatPrice(range[1])}
        {range[1] >= PRICE_RANGE.max ? "+" : ""} / day
      </p>
    </FilterGroup>
  );
}
