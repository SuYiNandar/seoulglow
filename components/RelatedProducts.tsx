import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/data/products";

type RelatedProductsProps = {
  products: Product[];
  currentProductId: number;
  category: string;
};

export default function RelatedProducts({
  products,
  currentProductId,
  category,
}: RelatedProductsProps) {
  // Find products in the same category
  const sameCategoryProducts = products.filter(
    (product) =>
      product.id !== currentProductId &&
      product.category === category
  );

  // Find other products if the category has too few
  const otherProducts = products.filter(
    (product) =>
      product.id !== currentProductId &&
      product.category !== category
  );

  // Show up to 4 related products
  const relatedProducts = [
    ...sameCategoryProducts,
    ...otherProducts,
  ].slice(0, 4);

  if (relatedProducts.length === 0) {
    return null;
  }

  return (
    <section className="mt-20 border-t border-[#EEDFE3] pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A94D6B]">
            Discover More
          </p>
          <h2 className="mt-3 font-serif text-3xl text-[#29252A]">
            You May Also Like
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Explore more Korean beauty essentials.
          </p>
        </div>
        <Link
          href="/shop"
          className="text-sm font-medium text-[#A94D6B] hover:underline"
        >
          View All Products →
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {relatedProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
