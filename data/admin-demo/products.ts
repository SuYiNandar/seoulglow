import { featuredProducts, products, PRODUCT_IMAGE_PLACEHOLDER } from "@/data/products";
import { retiredProducts } from "@/data/retired-products";
import type { AdminProduct } from "./types";

const activeDates = [
  "2026-10-18T09:00:00.000Z",
  "2026-10-18T09:10:00.000Z",
  "2026-10-18T09:20:00.000Z",
  "2026-10-18T09:30:00.000Z",
  "2026-10-18T09:40:00.000Z",
  "2026-10-18T09:50:00.000Z",
  "2026-10-18T10:00:00.000Z",
];

const retiredDates = [
  "2025-06-10T08:00:00.000Z",
  "2025-06-10T08:10:00.000Z",
  "2025-06-10T08:20:00.000Z",
  "2025-06-10T08:30:00.000Z",
  "2025-06-10T08:40:00.000Z",
  "2025-06-10T08:50:00.000Z",
  "2025-06-10T09:00:00.000Z",
];

export const adminDemoProducts: AdminProduct[] = [
  ...products.map((product, index) => {
    const featuredIndex = featuredProducts.findIndex((item) => item.id === product.id);
    return {
      id: product.id,
      name: product.name,
      cardName: product.cardName ?? null,
      brand: product.brand,
      category: product.category,
      description: product.description,
      priceSatang: Math.round(product.price * 100),
      status: "active" as const,
      featuredRank: featuredIndex >= 0 ? featuredIndex + 1 : null,
      image: product.image,
      createdAt: activeDates[index] ?? activeDates[0],
      updatedAt: activeDates[index] ?? activeDates[0],
    };
  }),
  ...retiredProducts.map((product, index) => ({
    id: product.id,
    name: product.name,
    cardName: null,
    brand: "Archived",
    category: "Retired",
    description: "Retired reference product preserved for existing browser data. Not available for purchase.",
    priceSatang: Math.round(product.price * 100),
    status: "retired" as const,
    featuredRank: null,
    image: PRODUCT_IMAGE_PLACEHOLDER,
    createdAt: retiredDates[index] ?? retiredDates[0],
    updatedAt: retiredDates[index] ?? retiredDates[0],
  })),
];

export const adminDemoProductCategories = Array.from(
  new Set(products.map((product) => product.category)),
).sort();
