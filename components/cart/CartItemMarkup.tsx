import Image from "next/image";
import Link from "next/link";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/data/products";
import type { OrderItem } from "@/data/orders";
import type { Product } from "@/data/products";

type CartItemMarkupProps = {
  item: OrderItem;
  product: Product | undefined;
  loading: boolean;
  error: string | null;
  failedImages: string[];
  onImageError: (src: string) => void;
  onRemove: (id: number) => Promise<boolean>;
  onDecrease: () => Promise<boolean>;
  onIncrease: () => Promise<boolean>;
};

export function renderCartItem({
  item,
  product,
  loading,
  error,
  failedImages,
  onImageError,
  onRemove,
  onDecrease,
  onIncrease,
}: CartItemMarkupProps) {
  if (!product) {
    return (
      <div key={item.id} className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-[#A94D6B]">
          {loading || error
            ? "Availability not verified"
            : "Retired product — unavailable"}
        </p>
        <h2 className="mt-2 text-lg font-semibold text-[#29252A]">{item.name}</h2>
        <p className="mt-2 text-sm text-gray-600">
          Saved quantity: {item.quantity} · Saved price: ฿
          {item.price.toLocaleString()}
        </p>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.name} from cart`}
          className="mt-2 min-h-11 px-2 text-sm text-red-700 hover:underline"
        >
          Remove saved item
        </button>
      </div>
    );
  }

  return (
    <div
      key={item.id}
      className="flex flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm sm:flex-row sm:items-center"
    >
      <Link
        href={`/products/${item.id}`}
        className="relative flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F8F5F3]"
      >
        <Image
          fill
          unoptimized={product.image.startsWith('/api/product-images/file/')}
          sizes="112px"
          src={
            failedImages.includes(product.image)
              ? PRODUCT_IMAGE_PLACEHOLDER
              : product.image
          }
          alt={
            product.image === PRODUCT_IMAGE_PLACEHOLDER ||
            failedImages.includes(product.image)
              ? `Product photo unavailable for ${item.name}`
              : item.name
          }
          onError={() => onImageError(product.image)}
          className="h-full w-full object-contain"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          href={`/products/${item.id}`}
          className="break-words text-lg font-semibold text-[#29252A] transition hover:text-[#A94D6B]"
        >
          {item.name}
        </Link>

        {product.brand && (
          <p className="mt-1 text-sm text-gray-600">{product.brand}</p>
        )}

        {(product.price !== item.price || product.name !== item.name) && (
          <p className="mt-2 text-sm text-[#704A58]">
            Current: {product.name} · ฿{product.price.toLocaleString()} (saved
            details below)
          </p>
        )}
        <p className="mt-2 font-medium text-[#A94D6B]">
          ฿{item.price.toLocaleString()}
        </p>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.name} from cart`}
          className="mt-1 min-h-11 px-2 text-sm text-red-700 hover:underline"
        >
          Remove
        </button>
      </div>
      <div className="flex shrink-0 flex-col gap-3">
        <div className="flex w-fit items-center rounded-full border border-pink-200 bg-white">
          <button
            type="button"
            disabled={item.quantity === 1}
            onClick={onDecrease}
            className="min-h-11 min-w-11 px-4 py-2 text-gray-700 transition hover:text-[#A94D6B] disabled:cursor-not-allowed disabled:opacity-30"
            aria-label={`Decrease quantity of ${item.name}`}
          >
            −
          </button>
          <span className="min-w-8 text-center text-gray-800">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={onIncrease}
            className="min-h-11 min-w-11 px-4 py-2 text-gray-700 transition hover:text-[#A94D6B]"
            aria-label={`Increase quantity of ${item.name}`}
          >
            +
          </button>
        </div>
        <p className="font-bold text-[#29252A] sm:text-right">
          ฿{(item.price * item.quantity).toLocaleString()}
        </p>
      </div>
    </div>
  );
}
