import { AlertTriangle, RotateCw } from "lucide-react";

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-destructive/30 bg-red-50/50 px-6 py-12 text-center">
      <AlertTriangle className="size-9 text-destructive" />
      <h3 className="font-heading text-lg font-bold text-navy">{title}</h3>
      <p className="max-w-md text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
        >
          <RotateCw className="size-4" />
          Try again
        </button>
      )}
    </div>
  );
}
