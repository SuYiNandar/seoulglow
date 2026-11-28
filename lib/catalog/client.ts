import type { CatalogProduct } from "./products";

export async function fetchActiveProducts(): Promise<CatalogProduct[]> {
  const response = await fetch("/api/products", { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const result = await response.json();
  if (!response.ok || !result.ok || !Array.isArray(result.products)) {
    throw new Error("The live catalog is temporarily unavailable. Please try again.");
  }
  return result.products;
}
