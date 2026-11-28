"use client";

import Link from "next/link";
import { useState } from "react";
import { calculateCartTotals } from "@/lib/cart-totals";
import Navbar from "@/components/Navbar";
import { useCart } from "@/context/CartContext";
import { useCatalog } from "@/lib/catalog/use-catalog";
import CatalogFeedback from "@/components/CatalogFeedback";
import { renderCartItem } from "@/components/cart/CartItemMarkup";
import { renderCartSummary } from "@/components/cart/CartSummaryMarkup";
import { getCartAvailability } from "@/lib/cart/cart-view";

export default function CartPage() {
  const {
    cart,
    isLoaded,
    removeFromCart,
    updateQuantity,
    acceptCurrentDetails,
    error: cartError,
  } = useCart();
  const { products, loading, error, reload } = useCatalog();
  const [failedImages, setFailedImages] = useState<string[]>([]);

  const { totalItems, subtotal } = calculateCartTotals(cart);
  const { issue, hasRetiredProducts } = getCartAvailability(
    cart,
    products,
    loading,
    error,
  );
  const markImageFailed = (src: string) => {
    setFailedImages((current) =>
      current.includes(src) ? current : [...current, src],
    );
  };

  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10">
          <p className="text-sm uppercase tracking-widest text-[#A94D6B]">
            Your Beauty Bag
          </p>
          <h1 className="mt-3 font-serif text-4xl text-[#29252A]">
            Shopping Cart
          </h1>
          <p className="mt-3 text-gray-600">
            {totalItems} item(s) in your cart
          </p>
        </div>

        <p className="mb-5 text-sm text-gray-600">
          Your cart is saved in this browser only.
        </p>
        <CatalogFeedback loading={loading} error={error} onRetry={reload} />
        {cartError && (
          <p role="alert" className="mb-4 text-red-700">
            {cartError}
          </p>
        )}
        {!isLoaded ? (
          <p className="text-gray-600">Loading cart...</p>
        ) : cart.length === 0 ? (
          <div className="rounded-2xl bg-white px-6 py-20 text-center shadow-sm">
            <div className="mb-5 text-6xl">🛍️</div>
            <h2 className="text-2xl font-semibold text-[#29252A]">
              Your cart is empty
            </h2>
            <p className="mt-3 text-gray-600">
              Discover your favorite Korean beauty products.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-block rounded-full bg-[#A94D6B] px-8 py-3 font-semibold text-white transition hover:bg-[#943E59]"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {hasRetiredProducts && (
                <p
                  role="status"
                  className="rounded-xl border border-[#EADBD5] bg-[#F5EBE8] p-4 text-sm text-[#704A58]"
                >
                  Unavailable products are still saved here. Remove saved items
                  to continue checkout; they will not be replaced or deleted
                  automatically.
                </p>
              )}
              {cart.map((item) => {
                const product = products.find((candidate) => candidate.id === item.id);

                return renderCartItem({
                  item,
                  product,
                  loading,
                  error,
                  failedImages,
                  onImageError: markImageFailed,
                  onRemove: removeFromCart,
                  onDecrease: () =>
                    updateQuantity(item.id, (current) => Math.max(1, current - 1)),
                  onIncrease: () => updateQuantity(item.id, (current) => current + 1),
                });
              })}

              <Link
                href="/shop"
                className="inline-block pt-4 text-sm font-medium text-[#A94D6B] hover:underline"
              >
                ← Continue Shopping
              </Link>
            </div>
            {renderCartSummary({
              totalItems,
              subtotal,
              loading,
              error,
              issue,
              hasRetiredProducts,
              onAcceptCurrentDetails: acceptCurrentDetails,
              onRetry: reload,
            })}
          </div>
        )}
      </section>
    </main>
  );
}
