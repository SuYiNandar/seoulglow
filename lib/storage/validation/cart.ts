import type { OrderItem } from "@/data/orders";
import { retiredProducts } from "@/data/retired-products";
import { isOrderItem, validateArray } from "./common";

// Validate saved snapshots without a hardcoded active catalog. Availability and
// current prices are checked separately against Supabase before demo checkout.
function isCartItem(value: unknown): value is OrderItem {
  if (!isOrderItem(value)) return false;
  const legacy = retiredProducts.find(product => product.id === value.id);
  return !legacy || (legacy.name === value.name && legacy.price === value.price);
}

export function validateCart(value: unknown) {
  const result = validateArray(value, isCartItem, (item) => item.id);
  const quantity = result.data.reduce((sum, item) => sum + item.quantity, 0);
  const cents = result.data.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(cents)) {
    return { data: [], invalid: true };
  }
  return result;
}
