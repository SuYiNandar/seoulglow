
"use client";

import { useWishlist } from "@/context/WishlistContext";

type WishlistButtonProps = {
  productId: number;
  productName: string;
};

export default function WishlistButton({
  productId,
  productName,
}: WishlistButtonProps) {
  const {
    isLoaded,
    isInWishlist,
    toggleWishlist,
  } = useWishlist();

  const isFavorite = isInWishlist(productId);

  return (
    <button
      type="button"
      disabled={!isLoaded}
      onClick={() => toggleWishlist(productId)}
      aria-label={
        isFavorite
          ? `Remove from Wishlist: ${productName}`
          : `Add to Wishlist: ${productName}`
      }
      aria-pressed={isFavorite}
      className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-wait ${
        isFavorite
          ? "border-[#C76E8B] bg-[#FFF0F4] text-[#A94D6B]"
          : "border-[#E8D5DC] bg-white text-[#29252A] hover:border-[#C76E8B] hover:text-[#A94D6B]"
      }`}
    >
      <span aria-hidden="true" className="text-xl leading-none">
        {isFavorite ? "♥" : "♡"}
      </span>

      <span>
        {isFavorite
          ? "Remove from Wishlist"
          : "Add to Wishlist"}
      </span>
    </button>
  );
}
