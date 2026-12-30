"use client";

import { useEffect, useState } from "react";
import type { DxfProduct } from "@/types";
import { useStore } from "./store";

// The store starts with a small local sample. Prefer the server-rendered slice
// until the live catalog arrives. Only fetch a second copy if sync stalls.
export function usePublicCatalog(initialProducts: DxfProduct[]) {
  const { products, catalogLoaded } = useStore();
  const [fallback, setFallback] = useState<DxfProduct[] | null>();
  useEffect(() => {
    if (catalogLoaded) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/catalog-slim.json", { signal: controller.signal });
        const data = response.ok ? await response.json() : null;
        if (!controller.signal.aborted) setFallback(Array.isArray(data) && data.length ? data : null);
      } catch {
        if (!controller.signal.aborted) setFallback(null);
      }
    }, 3000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [catalogLoaded]);
  return {
    catalog: catalogLoaded ? products : fallback ?? initialProducts,
    complete: catalogLoaded || !!fallback,
    failed: !catalogLoaded && fallback === null,
  };
}
