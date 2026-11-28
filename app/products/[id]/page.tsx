import { Suspense } from "react";
import Link from "next/link";
import ProductDetails from "@/components/product-details/ProductDetails";
import Navbar from "@/components/Navbar";
import ProductDetailsSkeleton from "./product-details-skeleton";

type Props = {
  params: Promise<{ id: string; }>;
};

export default function ProductDetailsPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <div className="mx-auto max-w-7xl px-5 py-4 sm:px-8 lg:py-5">
        <Link
          href="/shop"
          className="inline-flex min-h-11 items-center text-sm font-medium text-[#A94D6B] transition hover:underline"
        >
          ← Back to Shop
        </Link>
        <Suspense fallback={<ProductDetailsSkeleton />}>
          <ProductDetails params={params} />
        </Suspense>
      </div>
    </main>
  );
}
