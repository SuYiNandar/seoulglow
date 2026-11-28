import { retiredProducts } from "@/data/retired-products";
import type { Product } from "@/data/products";

export function getFavoriteProducts(wishlist: number[], products: Product[]) {
  return products.filter((product) => wishlist.includes(product.id));
}

export function getRetiredWishlistEntries(
  wishlist: number[],
  products: Product[],
) {
  return wishlist
    .filter((id) => !products.some((product) => product.id === id))
    .map((id) => ({
      id,
      name:
        retiredProducts.find((product) => product.id === id)?.name ??
        `Saved product #${id}`,
    }));
}
