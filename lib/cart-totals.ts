import type { OrderItem } from "@/data/orders";

export function calculateCartTotals(items: OrderItem[]) {
  return {
    totalItems: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + Math.round(item.price * 100) * item.quantity, 0) / 100,
  };
}
