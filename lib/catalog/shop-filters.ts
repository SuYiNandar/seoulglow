import type { CatalogProduct } from "@/lib/catalog/products";

export type ShopSort = "default" | "low-high" | "high-low";

export type ShopFilterInput = {
  search: string;
  category: string;
  sortBy: ShopSort;
};

export function getShopCategories(products: CatalogProduct[]): string[] {
  return ["All", ...Array.from(new Set(products.map((product) => product.category)))];
}

export function filterAndSortShopProducts(
  products: CatalogProduct[],
  { search, category, sortBy }: ShopFilterInput,
): CatalogProduct[] {
  const query = search.toLowerCase();

  return products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query);
      const matchesCategory = category === "All" || product.category === category;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "low-high") return a.price - b.price;
      if (sortBy === "high-low") return b.price - a.price;
      return 0;
    });
}
