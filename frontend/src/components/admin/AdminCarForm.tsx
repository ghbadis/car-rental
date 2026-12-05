"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ImagePlus, Loader2, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { createCar, deleteCarPhoto, getAdminCar, reorderCarPhotos, saveCar, uploadCarPhotos } from "@/lib/api/admin";
import { getBrands, getCategories } from "@/lib/api/cars";
import { ApiError } from "@/lib/api/client";
import { useApi } from "@/hooks/use-api";
import { AVAILABILITY_LABELS, carTitle, FUEL_LABELS, TRANSMISSION_LABELS } from "@/lib/format";
import { CarImage } from "@/components/shared/CarImage";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminCar, CarForm } from "@/types/admin";
import type { Brand, CarAvailability, Category, FuelType, Transmission } from "@/types/car";
import { cn } from "@/lib/utils";
import { AdminPageTitle } from "./AdminBits";
import { errorMessage, Field, inputClass, PrimaryButton, SectionCard } from "./ui";

const MAX_PHOTOS = 12;
const MAX_FILE_MB = 8;
const ACCEPTED = "image/jpeg,image/png,image/webp";

type FormState = {
  brandId: string;
  categoryId: string;
  model: string;
  trimLevel: string;
  year: string;
  pricePerDay: string;
  seats: string;
  doors: string;
  transmission: Transmission;
  fuelType: FuelType;
  engine: string;
  horsepower: string;
  luggageCapacity: string;
  color: string;
  airConditioning: boolean;
  availability: CarAvailability;
  featured: boolean;
  description: string;
  depositAmount: string;
  minDriverAge: string;
  mileageLimitKm: string;
  features: string[];
  plateNumber: string;
  currentMileage: string;
  nextServiceDate: string;
  nextServiceMileage: string;
};

const EMPTY: FormState = {
  brandId: "",
  categoryId: "",
  model: "",
  trimLevel: "",
  year: String(new Date().getFullYear()),
  pricePerDay: "",
  seats: "5",
  doors: "4",
  transmission: "AUTOMATIC",
  fuelType: "PETROL",
  engine: "",
  horsepower: "",
  luggageCapacity: "",
  color: "",
  airConditioning: true,
  availability: "AVAILABLE",
  featured: false,
  description: "",
  depositAmount: "0",
  minDriverAge: "21",
  mileageLimitKm: "",
  features: [],
  plateNumber: "",
  currentMileage: "0",
  nextServiceDate: "",
  nextServiceMileage: "",
};

const str = (v: number | null | undefined) => (v === null || v === undefined ? "" : String(v));

function fromCar(car: AdminCar): FormState {
  return {
    brandId: String(car.brand.id),
    categoryId: String(car.category.id),
    model: car.model,
    trimLevel: car.trimLevel ?? "",
    year: String(car.year),
    pricePerDay: String(car.pricePerDay),
    seats: String(car.seats),
    doors: String(car.doors),
    transmission: car.transmission,
    fuelType: car.fuelType,
    engine: car.engine,
    horsepower: String(car.horsepower),
    luggageCapacity: String(car.luggageCapacity),
    color: car.color,
    airConditioning: car.airConditioning,
    availability: car.availability,
    featured: car.featured,
    description: car.description,
    depositAmount: String(car.depositAmount),
    minDriverAge: String(car.minDriverAge),
    mileageLimitKm: str(car.mileageLimitKm),
    features: car.features,
    plateNumber: car.plateNumber ?? "",
    currentMileage: String(car.currentMileage),
    nextServiceDate: car.nextServiceDate ?? "",
    nextServiceMileage: str(car.nextServiceMileage),
  };
}

const num = (v: string) => Number(v.trim().replace(",", "."));
const optionalInt = (v: string) => (v.trim() === "" ? null : Math.trunc(num(v)));

/** Client checks that mirror the API; the API stays the authority (its field errors are shown too). */
function validate(f: FormState): Record<string, string> {
  const e: Record<string, string> = {};
  const int = (key: keyof FormState, min: number, max: number, label: string) => {
    const v = num(String(f[key]));
    if (String(f[key]).trim() === "" || !Number.isInteger(v) || v < min || v > max) {
      e[key] = `${label}: ${min}–${max}`;
    }
  };
  if (!f.brandId) e.brandId = "Choose a brand";
  if (!f.categoryId) e.categoryId = "Choose a category";
  if (!f.model.trim()) e.model = "Model is required";
  int("year", 1990, 2100, "Year");
  const price = num(f.pricePerDay);
  if (!f.pricePerDay.trim() || Number.isNaN(price) || price < 1) e.pricePerDay = "At least 1";
  int("seats", 1, 20, "Seats");
  int("doors", 1, 6, "Doors");
  if (!f.engine.trim()) e.engine = "Engine is required";
  int("horsepower", 1, 2000, "Horsepower");
  int("luggageCapacity", 0, 5000, "Luggage (L)");
  if (!f.color.trim()) e.color = "Color is required";
  if (!f.description.trim()) e.description = "Description is required";
  const deposit = num(f.depositAmount);
  if (f.depositAmount.trim() === "" || Number.isNaN(deposit) || deposit < 0) e.depositAmount = "0 or more";
  int("minDriverAge", 18, 99, "Age");
  if (f.mileageLimitKm.trim()) int("mileageLimitKm", 1, 100000, "Limit");
  int("currentMileage", 0, 2_000_000, "Mileage");
  if (f.nextServiceMileage.trim()) int("nextServiceMileage", 0, 2_000_000, "Mileage");
  return e;
}

function toRequest(f: FormState): CarForm {
  return {
    brandId: Number(f.brandId),
    categoryId: Number(f.categoryId),
    model: f.model.trim(),
    trimLevel: f.trimLevel.trim(),
    year: num(f.year),
    pricePerDay: Math.round(num(f.pricePerDay) * 100) / 100,
    seats: num(f.seats),
    doors: num(f.doors),
    transmission: f.transmission,
    fuelType: f.fuelType,
    engine: f.engine.trim(),
    horsepower: num(f.horsepower),
    luggageCapacity: num(f.luggageCapacity),
    color: f.color.trim(),
    airConditioning: f.airConditioning,
    availability: f.availability,
    featured: f.featured,
    description: f.description.trim(),
    depositAmount: Math.round(num(f.depositAmount) * 100) / 100,
    minDriverAge: num(f.minDriverAge),
    mileageLimitKm: optionalInt(f.mileageLimitKm),
    features: f.features,
    plateNumber: f.plateNumber.trim().toUpperCase(),
    currentMileage: num(f.currentMileage),
    nextServiceDate: f.nextServiceDate || null,
    nextServiceMileage: optionalInt(f.nextServiceMileage),
  };
}

// ---------------------------------------------------------------- features

function FeaturesInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const f = draft.trim();
    if (f && !value.some((v) => v.toLowerCase() === f.toLowerCase()) && value.length < 30) onChange([...value, f]);
    setDraft("");
  };
  return (
    <Field label="Features" hint="Press Enter to add (GPS, Bluetooth, Apple CarPlay…). Up to 30.">
      {(id) => (
        <div className="rounded-xl border border-input bg-white p-2 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
          {value.length > 0 && (
            <ul className="mb-2 flex flex-wrap gap-1.5">
              {value.map((f) => (
                <li
                  key={f}
                  className="inline-flex items-center gap-1 rounded-full bg-surface py-1 pr-1 pl-3 text-xs font-semibold text-navy"
                >
                  {f}
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((v) => v !== f))}
                    className="grid size-5 place-items-center rounded-full hover:bg-white"
                    aria-label={`Remove ${f}`}
                  >
                    <X className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            id={id}
            value={draft}
            maxLength={80}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                add();
              }
            }}
            onBlur={add}
            className="h-8 w-full px-1 text-sm text-navy outline-none"
          />
        </div>
      )}
    </Field>
  );
}

// ---------------------------------------------------------------- photos

function PhotoManager({ car, onChange }: { car: AdminCar; onChange: (car: AdminCar) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const images = car.images;

  const run = async (label: string, action: () => Promise<AdminCar>, success?: string) => {
    setBusy(label);
    try {
      onChange(await action());
      if (success) toast.success(success);
    } catch (err) {
      toast.error(errorMessage(err, "The photo could not be saved."));
    } finally {
      setBusy(null);
    }
  };

  const upload = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (input.current) input.current.value = "";
    if (!files.length) return;
    const tooBig = files.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) {
      toast.error(`${tooBig.name} is larger than ${MAX_FILE_MB} MB.`);
      return;
    }
    if (images.length + files.length > MAX_PHOTOS) {
      toast.error(`At most ${MAX_PHOTOS} photos per car.`);
      return;
    }
    run("upload", () => uploadCarPhotos(car.id, files), `${files.length} photo(s) added.`);
  };

  const move = (from: number, to: number) => {
    const next = [...images];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    run(`move:${from}`, () => reorderCarPhotos(car.id, next));
  };

  return (
    <SectionCard
      title="Photos"
      icon={ImagePlus}
      action={
        <>
          <input
            ref={input}
            type="file"
            accept={ACCEPTED}
            multiple
            hidden
            onChange={(e) => upload(e.target.files)}
          />
          <button
            type="button"
            disabled={busy !== null || images.length >= MAX_PHOTOS}
            onClick={() => input.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-50"
          >
            {busy === "upload" ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            Upload photos
          </button>
        </>
      }
    >
      <p className="mb-4 text-sm text-ink-muted">
        JPEG, PNG or WebP, up to {MAX_FILE_MB} MB each, {MAX_PHOTOS} photos max. The first photo is the main one shown on
        the website.
      </p>
      {images.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="grid h-40 w-full place-items-center rounded-2xl border-2 border-dashed border-border text-sm font-semibold text-ink-muted hover:border-brand hover:text-brand"
        >
          No photo yet — click to upload
        </button>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((src, i) => (
            <li key={src} className="overflow-hidden rounded-2xl border border-border">
              <div className="relative aspect-[16/10] bg-surface">
                <CarImage src={src} alt={`Photo ${i + 1} of ${carTitle(car)}`} sizes="(min-width: 1024px) 25vw, 50vw" />
                {i === 0 && (
                  <span className="absolute top-2 left-2 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
                    Main photo
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-1 p-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={busy !== null || i === 0}
                    onClick={() => move(i, i - 1)}
                    className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-navy disabled:opacity-30"
                    aria-label="Move left"
                    title="Move left"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null || i === 0}
                    onClick={() => move(i, 0)}
                    className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-surface hover:text-amber-600 disabled:opacity-30"
                    aria-label="Set as main photo"
                    title="Set as main photo"
                  >
                    <Star className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    if (window.confirm("Delete this photo?")) {
                      run(`delete:${i}`, () => deleteCarPhoto(car.id, src), "Photo deleted.");
                    }
                  }}
                  className="grid size-8 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
                  aria-label="Delete photo"
                  title="Delete"
                >
                  {busy === `delete:${i}` ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

// ---------------------------------------------------------------- form

function CarFormView({
  initial,
  car,
  brands,
  categories,
}: {
  initial: FormState;
  car: AdminCar | null;
  brands: Brand[];
  categories: Category[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [current, setCurrent] = useState(car);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set =
    <K extends keyof FormState>(key: K) =>
    (value: FormState[K]) =>
      setForm((f) => ({ ...f, [key]: value }));
  const text = (key: keyof FormState) => ({
    value: String(form[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value })),
    "aria-invalid": !!errors[key],
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const local = validate(form);
    setErrors(local);
    if (Object.keys(local).length) {
      toast.error("Please check the highlighted fields.");
      return;
    }
    setBusy(true);
    try {
      if (current) {
        const saved = await saveCar(current.id, toRequest(form));
        setCurrent(saved);
        toast.success("Vehicle saved.");
      } else {
        const created = await createCar(toRequest(form));
        toast.success("Vehicle created — now add its photos.");
        router.replace(`/admin/cars/${created.id}/edit`);
      }
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) {
        setErrors(err.fieldErrors);
        toast.error("Please check the highlighted fields.");
      } else {
        toast.error(errorMessage(err, "Could not save the vehicle."));
      }
    } finally {
      setBusy(false);
    }
  };

  const grid = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <>
      <Link
        href={current ? `/admin/cars/${current.id}` : "/admin/cars"}
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-navy"
      >
        <ArrowLeft className="size-4" /> {current ? "Vehicle history" : "All cars"}
      </Link>
      <AdminPageTitle
        title={current ? `Edit ${carTitle(current)}` : "Add a car"}
        subtitle={current ? "Changes are visible on the website immediately." : "Photos can be added once the car is created."}
      />

      <form onSubmit={submit} noValidate className="space-y-6">
        <SectionCard title="Vehicle">
          <div className={grid}>
            <Field label="Brand" error={errors.brandId}>
              {(id) => (
                <select id={id} {...text("brandId")} className={inputClass}>
                  <option value="">Choose…</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Model" error={errors.model}>
              {(id) => <input id={id} maxLength={80} {...text("model")} className={inputClass} />}
            </Field>
            <Field label="Trim level" error={errors.trimLevel}>
              {(id) => <input id={id} maxLength={80} {...text("trimLevel")} className={inputClass} />}
            </Field>
            <Field label="Category" error={errors.categoryId}>
              {(id) => (
                <select id={id} {...text("categoryId")} className={inputClass}>
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Year" error={errors.year}>
              {(id) => <input id={id} inputMode="numeric" {...text("year")} className={inputClass} />}
            </Field>
            <Field label="Plate number" error={errors.plateNumber}>
              {(id) => (
                <input id={id} maxLength={20} {...text("plateNumber")} className={cn(inputClass, "font-mono uppercase")} />
              )}
            </Field>
            <Field label="Color" error={errors.color}>
              {(id) => <input id={id} maxLength={40} {...text("color")} className={inputClass} />}
            </Field>
            <Field label="Transmission" error={errors.transmission}>
              {(id) => (
                <select id={id} {...text("transmission")} className={inputClass}>
                  {(Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((t) => (
                    <option key={t} value={t}>
                      {TRANSMISSION_LABELS[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Fuel" error={errors.fuelType}>
              {(id) => (
                <select id={id} {...text("fuelType")} className={inputClass}>
                  {(Object.keys(FUEL_LABELS) as FuelType[]).map((t) => (
                    <option key={t} value={t}>
                      {FUEL_LABELS[t]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Engine" error={errors.engine} hint="e.g. 2.0 TDI">
              {(id) => <input id={id} maxLength={40} {...text("engine")} className={inputClass} />}
            </Field>
            <Field label="Horsepower" error={errors.horsepower}>
              {(id) => <input id={id} inputMode="numeric" {...text("horsepower")} className={inputClass} />}
            </Field>
            <Field label="Seats" error={errors.seats}>
              {(id) => <input id={id} inputMode="numeric" {...text("seats")} className={inputClass} />}
            </Field>
            <Field label="Doors" error={errors.doors}>
              {(id) => <input id={id} inputMode="numeric" {...text("doors")} className={inputClass} />}
            </Field>
            <Field label="Luggage capacity (L)" error={errors.luggageCapacity}>
              {(id) => <input id={id} inputMode="numeric" {...text("luggageCapacity")} className={inputClass} />}
            </Field>
            <label className="flex items-center gap-2.5 self-end pb-3 text-sm font-semibold text-navy">
              <input
                type="checkbox"
                checked={form.airConditioning}
                onChange={(e) => set("airConditioning")(e.target.checked)}
                className="size-4 accent-brand"
              />
              Air conditioning
            </label>
          </div>
          <div className="mt-4 space-y-4">
            <Field label="Description" error={errors.description}>
              {(id) => (
                <textarea id={id} rows={4} maxLength={5000} {...text("description")} className={`${inputClass} h-auto py-2.5`} />
              )}
            </Field>
            <FeaturesInput value={form.features} onChange={set("features")} />
          </div>
        </SectionCard>

        <SectionCard title="Rental terms & status">
          <div className={grid}>
            <Field label="Price per day" error={errors.pricePerDay}>
              {(id) => <input id={id} inputMode="decimal" {...text("pricePerDay")} className={inputClass} />}
            </Field>
            <Field label="Deposit" error={errors.depositAmount}>
              {(id) => <input id={id} inputMode="decimal" {...text("depositAmount")} className={inputClass} />}
            </Field>
            <Field label="Minimum driver age" error={errors.minDriverAge}>
              {(id) => <input id={id} inputMode="numeric" {...text("minDriverAge")} className={inputClass} />}
            </Field>
            <Field label="Mileage limit (km / day)" error={errors.mileageLimitKm} hint="Leave empty for unlimited.">
              {(id) => <input id={id} inputMode="numeric" {...text("mileageLimitKm")} className={inputClass} />}
            </Field>
            <Field
              label="Availability"
              error={errors.availability}
              hint="Reserved / on rental are computed from bookings."
            >
              {(id) => (
                <select id={id} {...text("availability")} className={inputClass}>
                  {(Object.keys(AVAILABILITY_LABELS) as CarAvailability[]).map((a) => (
                    <option key={a} value={a}>
                      {AVAILABILITY_LABELS[a]}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <label className="flex items-center gap-2.5 self-end pb-3 text-sm font-semibold text-navy">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => set("featured")(e.target.checked)}
                className="size-4 accent-brand"
              />
              Featured on the home page
            </label>
          </div>
        </SectionCard>

        <SectionCard title="Mileage & servicing">
          <div className={grid}>
            <Field label="Current mileage (km)" error={errors.currentMileage} hint="Updated automatically at each return.">
              {(id) => <input id={id} inputMode="numeric" {...text("currentMileage")} className={inputClass} />}
            </Field>
            <Field label="Next service date" error={errors.nextServiceDate}>
              {(id) => <input id={id} type="date" {...text("nextServiceDate")} className={inputClass} />}
            </Field>
            <Field label="Next service at (km)" error={errors.nextServiceMileage}>
              {(id) => <input id={id} inputMode="numeric" {...text("nextServiceMileage")} className={inputClass} />}
            </Field>
          </div>
        </SectionCard>

        <div className="flex justify-end">
          <PrimaryButton type="submit" busy={busy} className="min-w-40">
            {current ? "Save changes" : "Create vehicle"}
          </PrimaryButton>
        </div>
      </form>

      {current && (
        <div className="mt-6">
          <PhotoManager car={current} onChange={setCurrent} />
        </div>
      )}
    </>
  );
}

function useCatalog() {
  const brands = useApi("catalog:brands", getBrands);
  const categories = useApi("catalog:categories", getCategories);
  return { brands, categories };
}

export function AdminCarCreate() {
  const { brands, categories } = useCatalog();
  if (brands.status === "error") return <ErrorState message={brands.error.message} onRetry={brands.retry} />;
  if (categories.status === "error") return <ErrorState message={categories.error.message} onRetry={categories.retry} />;
  if (brands.status === "loading" || categories.status === "loading") {
    return <Skeleton className="h-[640px] rounded-3xl" aria-busy="true" />;
  }
  return <CarFormView initial={EMPTY} car={null} brands={brands.data} categories={categories.data} />;
}

export function AdminCarEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { brands, categories } = useCatalog();
  const car = useApi(`admin:car-edit:${id}`, (signal) => getAdminCar(id, signal));
  for (const r of [car, brands, categories]) {
    if (r.status === "error") {
      const notFound = r === car && (r.error.status === 404 || r.error.status === 400);
      return (
        <ErrorState
          title={notFound ? "Vehicle not found" : undefined}
          message={notFound ? "This vehicle does not exist." : r.error.message}
          onRetry={notFound ? undefined : r.retry}
        />
      );
    }
  }
  if (car.status !== "success" || brands.status !== "success" || categories.status !== "success") {
    return <Skeleton className="h-[640px] rounded-3xl" aria-busy="true" />;
  }
  return (
    <CarFormView
      key={car.data.id}
      initial={fromCar(car.data)}
      car={car.data}
      brands={brands.data}
      categories={categories.data}
    />
  );
}
