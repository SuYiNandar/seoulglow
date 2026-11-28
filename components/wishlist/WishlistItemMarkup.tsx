import ProductCard from "@/components/ProductCard";
import type { Product } from "@/data/products";

export function renderWishlistProduct(
  product: Product,
  onRemove: (id: number) => Promise<boolean>,
) {
  return (
    <div key={product.id} className="relative min-w-0">
      <ProductCard product={product} />
      <button
        type="button"
        onClick={() => onRemove(product.id)}
        aria-label={`Remove ${product.name} from wishlist`}
        className="mt-3 min-h-11 w-full rounded-full border border-[#C76E8B] px-4 py-2 text-sm font-medium text-[#A94D6B] transition hover:bg-pink-50"
      >
        Remove from Wishlist
      </button>
    </div>
  );
}

export function renderRetiredWishlistProduct(
  product: { id: number; name: string },
  onRemove: (id: number) => Promise<boolean>,
) {
  return (
    <div
      key={product.id}
      className="rounded-2xl border border-[#EADBD5] bg-white p-5"
    >
      <p className="text-sm font-medium text-[#A94D6B]">
        Retired product — unavailable
      </p>
      <h3 className="mt-2 font-serif text-xl text-[#29252A]">{product.name}</h3>
      <p className="mt-3 text-sm text-gray-600">
        Saved from the previous collection. Kept until you choose to remove it.
      </p>
      <button
        type="button"
        onClick={() => onRemove(product.id)}
        aria-label={`Remove ${product.name} from wishlist`}
        className="mt-3 min-h-11 w-full rounded-full border border-[#C76E8B] px-4 py-2 text-sm font-medium text-[#A94D6B] hover:bg-pink-50"
      >
        Remove from Wishlist
      </button>
    </div>
  );
}
