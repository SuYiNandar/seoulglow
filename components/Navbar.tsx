
"use client";

import Link from "next/link";
import AuthNav from "@/components/auth/AuthNav";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export default function Navbar() {
  const { cart, isLoaded: cartLoaded, error: cartError } = useCart();
  const { wishlist, isLoaded: wishlistLoaded, error: wishlistError } = useWishlist();

  // Calculate total cart items
  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Calculate total wishlist items
  const wishlistCount = wishlist.length;

  return (
    <header className="border-b border-[#F2E6E8] bg-[#FFF9F7]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-5 py-4 sm:px-8 lg:flex-row">
        {/* Website Logo */}
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-2xl font-bold text-[#A94D6B]"
        >
          SeoulGlow
        </Link>

        {/* Navigation Menu */}
        <nav aria-label="Main navigation" className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:gap-x-5">
          {/* Home */}
          <Link
            href="/"
            className="inline-flex min-h-11 items-center px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base"
          >
            Home
          </Link>

          {/* Shop */}
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base"
          >
            Shop
          </Link>

          {/* Order History */}
          <Link
            href="/orders"
            className="inline-flex min-h-11 items-center px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base"
          >
            Orders
          </Link>

          {/* Wishlist */}
          <Link
            href="/wishlist"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base"
          >
            Wishlist

            {wishlistLoaded && wishlistCount > 0 && (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#A94D6B] px-1.5 text-xs font-semibold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          {/* Shopping Cart */}
          <Link
            href="/cart"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base"
          >
            Cart

            {cartLoaded && cartCount > 0 && (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#A94D6B] px-1.5 text-xs font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          <AuthNav />
        </nav>
      </div>
      {(cartError || wishlistError) && (
        <div role="alert" className="mx-auto max-w-7xl px-6 pb-4 text-sm text-red-600">
          {cartError && <p>{cartError}</p>}
          {wishlistError && <p>{wishlistError}</p>}
        </div>
      )}
    </header>
  );
}
