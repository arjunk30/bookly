"use client";

import { useEffect, useState } from "react";
import type { Slot } from "@/lib/availability";

type Query = { business: string; service: string; staff: string; date: string };

type Result =
  | { key: string; status: "ok"; slots: Slot[] }
  | { key: string; status: "error"; message: string };

/**
 * Fetches open slots from our Route Handler whenever the query changes.
 *
 * Trick: we remember which query (`key`) each result belongs to. If the stored
 * result's key doesn't match the current query, we're loading. No separate
 * "loading" state to keep in sync, and stale responses are simply ignored.
 */
export function useSlots(query: Query | null) {
  const key = query ? new URLSearchParams(query).toString() : null;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController(); // cancel if the user clicks another date

    fetch(`/api/availability?${key}`, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Could not load times");
        setResult({ key, status: "ok", slots: body.slots });
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") setResult({ key, status: "error", message: err.message });
      });

    return () => controller.abort();
  }, [key]);

  if (!key) return { status: "idle" as const };
  if (!result || result.key !== key) return { status: "loading" as const };
  return result;
}
