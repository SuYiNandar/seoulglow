"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CatalogFeedback from "@/components/CatalogFeedback";
import ProductCard from "@/components/ProductCard";
import { useCatalog } from "@/lib/catalog/use-catalog";
import {
  filterAndSortShopProducts,
  getShopCategories,
  type ShopSort,
} from "@/lib/catalog/shop-filters";

export default function ShopContent() {
  const { products, loading, error, reload } = useCatalog();
  const categories = getShopCategories(products);
  const router = useRouter();
  const searchParams = useSearchParams();

  const categoryFromUrl = searchParams.get("category");

  const selectedCategory =
    categoryFromUrl
      ? categoryFromUrl
      : "All";

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<ShopSort>("default");

  const filteredProducts = filterAndSortShopProducts(products, {
    search,
    category: selectedCategory,
    sortBy,
  });

  const handleCategoryChange = (category: string) => {
    if (category === "All") {
      router.push("/shop");
    } else {
      router.push(
        `/shop?category=${encodeURIComponent(category)}`
      );
    }
  };

  const handleClearFilters = () => {
    setSearch("");
    setSortBy("default");
    router.push("/shop");
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-14">
      <div className="mb-12 text-center">
        <p className="mb-3 text-xs uppercase tracking-[0.2em] text-[#A94D6B]">
          Discover SeoulGlow
        </p>
        <h1 className="font-serif text-4xl text-[#29252A] sm:text-5xl">
          Shop All Products
        </h1>
        <p className="mt-4 text-gray-600">
          Explore Korean skincare, makeup, lip care and body care.
        </p>
      </div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <input
          type="search"
          aria-label="Search products or brands"
          placeholder="Search products or brands..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-full border border-[#EADBD5] bg-white px-6 py-3 text-[#29252A] outline-none focus:border-[#C76E8B] md:max-w-md"
        />
        <select
          aria-label="Sort products by price"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ShopSort)}
          className="rounded-full border border-[#EADBD5] bg-white px-6 py-3 text-[#29252A] outline-none focus:border-[#C76E8B]"
        >
          <option value="default">Sort by: Default</option>
          <option value="low-high">Price: Low to High</option>
          <option value="high-low">Price: High to Low</option>
        </select>
      </div>
      <div className="mb-8 flex flex-wrap gap-3">
        {Array.from(new Set([...categories, selectedCategory])).map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => handleCategoryChange(category)}
            aria-pressed={selectedCategory === category}
            className={`min-h-11 rounded-full border px-6 py-2 text-sm transition ${selectedCategory === category
                ? "border-[#C76E8B] bg-[#A94D6B] text-white"
                : "border-[#EADBD5] bg-white text-gray-600 hover:border-[#C76E8B]"
              }`}
          >
            {category}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p role="status" aria-live="polite" className="text-sm text-gray-600">
          {loading ? "Checking collection…" : error ? "Collection unavailable" : `Showing ${filteredProducts.length} ${filteredProducts.length === 1 ? "product" : "products"}`}
        </p>
        <button
          type="button"
          onClick={handleClearFilters}
          className="min-h-11 px-2 text-sm text-[#A94D6B] underline underline-offset-4 hover:text-[#A94D6B]"
        >
          Clear Filters
        </button>
      </div>

      {loading || error ? <CatalogFeedback loading={loading} error={error} onRetry={reload} /> : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <h2 className="sr-only">Products</h2>
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-[#F5EBE8] px-6 py-20 text-center">
          <h2 className="font-serif text-2xl text-[#29252A]">
            No products found
          </h2>
          <p className="mt-3 text-gray-600">
            Try another search or select a different category.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="mt-6 rounded-full bg-[#A94D6B] px-7 py-3 text-white hover:bg-[#943E59]"
          >
            View All Products
          </button>
        </div>
      )}
    </section>
  );
}
