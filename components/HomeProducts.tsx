"use client";
import ProductCard from "./ProductCard";
import CatalogFeedback from "./CatalogFeedback";
import { useCatalog } from "@/lib/catalog/use-catalog";

export default function HomeProducts({ featured = false }: { featured?: boolean }) {
  const { products, loading, error, reload } = useCatalog();
  if (loading || error) return <CatalogFeedback loading={loading} error={error} onRetry={reload} />;
  const ranked = products.filter(product => product.featuredRank !== null);
  const selection = (featured && ranked.length ? ranked : products).slice(0, 4);
  if (!selection.length) return <p className="py-8 text-center text-gray-600">Our next collection is coming soon.</p>;
  return <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {selection.map(product => <ProductCard key={product.id} product={product} variant={featured ? "featured" : "default"} />)}
  </div>;
}
