import { PRODUCT_IMAGE_PLACEHOLDER, type Product } from "@/data/products";
import type { OrderItem } from "@/data/orders";

export type CatalogProduct = Product & { featuredRank: number | null };
export type PublicProductRow = {
  id: number; name: string; card_name: string | null; brand: string; category: string;
  description: string; price_satang: number; featured_rank: number | null;
  product_images: { url: string; sort_order: number }[];
};

// Only allow our supplied photos and the private-storage image proxy.
export function safeProductImage(url: string) {
  return /^\/(?:products|images)\/[a-zA-Z0-9_./-]+$/.test(url) && !url.includes("..") ||
    /^\/api\/product-images\/file\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(url)
    ? url : PRODUCT_IMAGE_PLACEHOLDER;
}

export function toCatalogProduct(row: PublicProductRow): CatalogProduct {
  const satang = Number(row.price_satang);
  if (!Number.isSafeInteger(satang) || satang < 0) throw new Error("Invalid product price.");
  const images = [...row.product_images].sort((a, b) => a.sort_order - b.sort_order)
    .map(image => safeProductImage(image.url));
  return {
    id: row.id, name: row.name, cardName: row.card_name ?? undefined,
    brand: row.brand, category: row.category, description: row.description,
    price: satang / 100, featuredRank: row.featured_rank,
    image: images[0] ?? PRODUCT_IMAGE_PLACEHOLDER, images,
  };
}

export function cartCatalogIssue(items: OrderItem[], products: Product[]): string | null {
  if (items.some(item => !products.some(product => product.id === item.id))) {
    return "Your cart contains retired products or unavailable products. Remove them before checkout. Nothing has been changed.";
  }
  if (items.some(item => products.some(product => product.id === item.id &&
    (product.name !== item.name || Math.round(product.price * 100) !== Math.round(item.price * 100))))) {
    return "Product details or prices have changed. Return to your cart and accept the current details before checkout.";
  }
  return null;
}
