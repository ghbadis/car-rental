import Image from "next/image";
import { CarFront } from "lucide-react";
import { API_BASE_URL } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** Photos uploaded from the back office are served by the API (/uploads/...); bundled ones by Next. */
export function resolveCarImage(src: string): string {
  return src.startsWith("/uploads/") ? `${API_BASE_URL}${src}` : src;
}

type Props = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** next/image for car photos (always used with `fill`), with a placeholder when the car has no photo. */
export function CarImage({ src, alt, sizes, className, priority }: Props) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt || "No photo"}
        className="absolute inset-0 grid place-items-center bg-surface text-navy/20"
      >
        <CarFront className="size-1/4 max-h-24 max-w-24" strokeWidth={1.5} />
      </div>
    );
  }
  const uploaded = src.startsWith("/uploads/");
  return (
    <Image
      src={resolveCarImage(src)}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      // Uploaded photos come from the API host: served as-is (already resized by the browser).
      unoptimized={uploaded}
      className={cn("object-cover", className)}
    />
  );
}
