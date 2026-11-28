import { calculateCartTotals } from "@/lib/cart-totals";
import type { DemoOrder, OrderItem } from "@/data/orders";

export function createDemoOrder(
  items: OrderItem[],
  now = new Date(),
): DemoOrder {
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const randomPart = crypto.randomUUID().slice(0, 8).toUpperCase();
  const orderItems = items.map((item) => ({ ...item }));
  const totals = calculateCartTotals(orderItems);

  return {
    orderId: `SG-${datePart}-${randomPart}`,
    createdAt: now.toISOString(),
    items: orderItems,
    totalItems: totals.totalItems,
    total: totals.subtotal,
    status: "Demo Confirmed",
  };
}
