"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import { useCatalog } from "@/lib/catalog/use-catalog";
import CatalogFeedback from "@/components/CatalogFeedback";
import { useWishlist } from "@/context/WishlistContext";
import {
  getFavoriteProducts,
  getRetiredWishlistEntries,
} from "@/lib/wishlist/wishlist-view";
import {
  renderRetiredWishlistProduct,
  renderWishlistProduct,
} from "@/components/wishlist/WishlistItemMarkup";

export default function WishlistPage() {
  const { products, loading, error, reload } = useCatalog();
  const { wishlist, isLoaded, removeFromWishlist } = useWishlist();

  const favoriteProducts = getFavoriteProducts(wishlist, products);
  const retiredEntries = getRetiredWishlistEntries(wishlist, products);

  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <section className="mx-auto max-w-7xl px-6 py-12">
        <p className="text-sm uppercase tracking-widest text-[#A94D6B]">
          Saved with Love
        </p>
        <h1 className="mt-3 font-serif text-4xl text-[#29252A]">
          My Wishlist
        </h1>
        <p className="mt-3 text-gray-600">
          Your favorites, saved to your account. Sign in to view or save products.
        </p>

        <CatalogFeedback loading={loading} error={error} onRetry={reload} />
        {!isLoaded ? (
          <p className="mt-12 text-gray-600">Loading wishlist...</p>
        ) : wishlist.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white px-6 py-20 text-center shadow-sm">
            <div className="text-6xl">♡</div>
            <h2 className="mt-5 text-2xl font-semibold text-[#29252A]">
              Your wishlist is empty
            </h2>
            <p className="mt-3 text-gray-600">
              Save the beauty products you love.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-block rounded-full bg-[#A94D6B] px-8 py-3 font-semibold text-white hover:bg-[#943E59]"
            >
              Explore Products
            </Link>
          </div>
        ) : loading || error ? null : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <h2 className="sr-only">Saved products</h2>
            {favoriteProducts.map((product) =>
              renderWishlistProduct(product, removeFromWishlist),
            )}
            {retiredEntries.map((product) =>
              renderRetiredWishlistProduct(product, removeFromWishlist),
            )}
          </div>
        )}
      </section>
    </main>
  );
}
