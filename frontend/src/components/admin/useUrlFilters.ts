"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * List filters kept in the URL (?<filterKey>=…&search=…&page=…) so they survive
 * reloads and the back button. The search box is debounced before it reaches the URL.
 */
export function useUrlFilters<F extends string>(filterKey: string, allowed: readonly F[]) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const filter = allowed.find((v) => v === params.get(filterKey));
  const search = params.get("search") ?? "";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [searchInput, setSearchInput] = useState(search);

  const update = (next: { filter?: F; search?: string; page?: number }) => {
    const merged = { filter, search, page, ...next };
    const qs = new URLSearchParams();
    if (merged.filter) qs.set(filterKey, merged.filter);
    if (merged.search) qs.set("search", merged.search);
    if (merged.page) qs.set("page", String(merged.page));
    const s = qs.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  useEffect(() => {
    const term = searchInput.trim();
    if (term === search) return;
    const t = window.setTimeout(() => update({ search: term, page: 0 }), 350);
    return () => window.clearTimeout(t);
    // `update` is re-created each render; only the typed text should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  return { filter, search, page, searchInput, setSearchInput, update };
}
