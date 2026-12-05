import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" && "mx-auto max-w-2xl text-center", className)}>
      {eyebrow && (
        <p className="mb-2 text-sm font-semibold tracking-[0.18em] text-brand uppercase">{eyebrow}</p>
      )}
      <h2 className="font-heading text-3xl font-extrabold text-navy sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-2 text-base text-ink-muted sm:text-lg">{subtitle}</p>}
    </div>
  );
}
