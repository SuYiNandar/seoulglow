"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchActiveProducts } from "./client";
import type { CatalogProduct } from "./products";

// Share simultaneous reads, but never retain a stale catalog as an offline fallback.
let pending: Promise<CatalogProduct[]> | null = null;
function loadCatalog() {
  pending ??= fetchActiveProducts().finally(() => { pending = null; });
  return pending;
}

export function useCatalog() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(false);
  const reload = useCallback(() => loadCatalog().then(fresh => {
    if (mounted.current) { setProducts(fresh); setError(null); }
  }).catch(() => {
    if (mounted.current) { setProducts([]); setError("The live catalog is temporarily unavailable. Please try again."); }
  }).finally(() => {
    if (mounted.current) setLoading(false);
  }), []);
  useEffect(() => {
    mounted.current = true;
    void reload();
    const refresh = () => { void reload(); };
    window.addEventListener("focus", refresh);
    window.addEventListener("product-images-saved", refresh);
    return () => {
      mounted.current = false;
      window.removeEventListener("focus", refresh);
      window.removeEventListener("product-images-saved", refresh);
    };
  }, [reload]);
  return { products, loading, error, reload };
}
