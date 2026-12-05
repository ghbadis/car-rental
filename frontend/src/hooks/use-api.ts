"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";

type Result<T> =
  | { key: string; status: "success"; data: T; error: null }
  | { key: string; status: "error"; data: null; error: ApiError };

export type ApiState<T> =
  | { status: "loading"; data: null; error: null; retry: () => void }
  | { status: "success"; data: T; error: null; retry: () => void }
  | { status: "error"; data: null; error: ApiError; retry: () => void };

/**
 * Loads data from the API on the client.
 * `key` identifies the request: whenever it changes, the previous request is
 * aborted and a new one starts. Loading state is derived (no setState in the effect body).
 */
export function useApi<T>(key: string, loader: (signal: AbortSignal) => Promise<T>): ApiState<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const requestKey = `${key}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    loader(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key: requestKey, status: "success", data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const error = err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Please try again.");
        setResult({ key: requestKey, status: "error", data: null, error });
      });
    return () => controller.abort();
    // The loader is re-created on every render; `requestKey` captures what it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (!result || result.key !== requestKey) {
    return { status: "loading", data: null, error: null, retry };
  }
  return result.status === "success"
    ? { status: "success", data: result.data, error: null, retry }
    : { status: "error", data: null, error: result.error, retry };
}
