import { cartCatalogIssue } from "@/lib/catalog/products";
import type { OrderItem } from "@/data/orders";
import type { Product } from "@/data/products";

export function getCartAvailability(
  cart: OrderItem[],
  products: Product[],
  loading: boolean,
  error: string | null,
) {
  if (loading || error) {
    return { issue: null, hasRetiredProducts: false };
  }

  return {
    issue: cartCatalogIssue(cart, products),
    hasRetiredProducts: cart.some(
      (item) => !products.some((product) => product.id === item.id),
    ),
  };
}
