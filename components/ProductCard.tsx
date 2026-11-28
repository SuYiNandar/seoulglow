"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useWishlist } from "@/context/WishlistContext";
import ProductRating from "@/components/ProductRating";
import { PRODUCT_IMAGE_PLACEHOLDER, type Product } from "@/data/products";

type ProductCardProps = {
  product: Product;
  variant?: "default" | "featured";
};

export default function ProductCard({ product, variant = "default" }: ProductCardProps) {
  const { id, name, brand, price, category } = product;
  const image = product.image;
  const { isLoaded, isInWishlist, toggleWishlist } = useWishlist();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageSource = failedImage === image ? PRODUCT_IMAGE_PLACEHOLDER : image;
  const cardName = product.cardName ?? name;

  const isFavorite = isInWishlist(id);
  const isFeatured = variant === "featured";

  return (
    <div className={isFeatured
      ? "group relative min-w-0 overflow-hidden rounded-2xl border border-[#E6DAD2] bg-[#FFFCF8] shadow-[0_2px_8px_rgba(70,45,35,0.03)] transition-[border-color,box-shadow] duration-300 hover:border-[#CDA9B4] hover:shadow-[0_8px_24px_rgba(70,45,35,0.08)]"
      : "group relative min-w-0 overflow-hidden rounded-xl border border-[#F0E7E4] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg"}>
      <button
        type="button"
        disabled={!isLoaded}
        onClick={() => toggleWishlist(id)}
        aria-label={
          isFavorite
            ? `Remove ${name} from wishlist`
            : `Add ${name} to wishlist`
        }
        aria-pressed={isFavorite}
        className={isFeatured
          ? "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#EADBD5] bg-[#FFFCF8] text-xl shadow-sm transition-colors hover:bg-[#F8E8ED] disabled:cursor-wait"
          : "absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl shadow-sm transition hover:scale-110 disabled:cursor-wait"}
      >
        <span
          aria-hidden="true"
          className={
            isFavorite
              ? "text-[#A94D6B]"
              : "text-gray-600"
          }
        >
          {isFavorite ? "♥" : "♡"}
        </span>
      </button>
      <Link href={`/products/${id}`} className="block focus-visible:outline-offset-[-3px]">
        <div className={isFeatured
          ? "relative flex h-60 items-center justify-center overflow-hidden border-b border-[#EEE4DC] bg-[#F5F0E9] sm:h-64"
          : "relative flex h-72 items-center justify-center overflow-hidden bg-[#F9F1F2]"}>
          <Image
            src={imageSource}
            unoptimized={imageSource.startsWith('/api/product-images/file/')}
            alt={imageSource === PRODUCT_IMAGE_PLACEHOLDER ? `Product photo unavailable for ${name}` : name}
            onError={() => setFailedImage(image)}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={isFeatured
              ? "object-contain p-4"
              : "object-contain p-10 transition-transform duration-500 group-hover:scale-105"}
          />
        </div>
        {isFeatured ? (
          <div className="p-5">
            <p className="truncate text-[10px] font-semibold uppercase leading-4 tracking-[0.16em] text-[#75665F]">{brand}</p>
            <h3 className="mt-1.5 line-clamp-2 h-12 break-words font-serif text-xl font-medium leading-6 text-[#29252A]" title={name} aria-label={name}>
              {cardName}
            </h3>
            <p className="mt-1 text-xl font-semibold leading-7 tabular-nums text-[#A94D6B]">
              ฿{price.toLocaleString()}
            </p>
            <span className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-lg border border-[#E5D5CD] bg-[#F8F1EB] px-3 text-xs font-semibold text-[#704A58] transition-colors group-hover:border-[#A94D6B] group-hover:bg-[#A94D6B] group-hover:text-white group-focus-within:border-[#A94D6B]">
              View Details <span aria-hidden="true" className="text-lg font-normal">↗</span>
            </span>
          </div>
        ) : (
        <div className="px-5 pb-6 pt-5">
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#A94D6B]">
            {category}
          </p>
          <p className="mt-3 text-xs uppercase tracking-wide text-gray-600">
            {brand}
          </p>
          <h3 className="mt-2 min-h-12 text-base font-medium leading-6 text-[#29252A]" title={name} aria-label={name}>
            {cardName}
          </h3>
          <ProductRating productId={id} />
          <p className="mt-4 text-lg font-semibold text-[#A94D6B]">
            ฿{price.toLocaleString()}
          </p>
          <div className="mt-5 border-t border-[#F2E6E8] pt-4 text-center text-xs font-semibold uppercase tracking-widest text-[#29252A] transition group-hover:text-[#A94D6B]">
            View Details
          </div>
        </div>
        )}
      </Link>
    </div>
  );
}
