import type { DemoOrder } from "@/data/orders";
import {
  isDate,
  isOrderItem,
  isQuantity,
  isRecord,
  isText,
  validateArray,
} from "./common";

function isOrder(value: unknown): value is DemoOrder {
  if (!isRecord(value) || !isText(value.orderId) || !isDate(value.createdAt) ||
    value.status !== "Demo Confirmed" || !isQuantity(value.totalItems) ||
    typeof value.total !== "number" || !Number.isFinite(value.total) || value.total < 0) {
    return false;
  }
  const items = validateArray(value.items, isOrderItem, (item) => item.id);
  if (items.invalid || items.data.length === 0) return false;
  const quantity = items.data.reduce((sum, item) => sum + item.quantity, 0);
  const cents = items.data.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  return Number.isSafeInteger(quantity) && Number.isSafeInteger(cents) &&
    value.totalItems === quantity && Math.abs(value.total * 100 - cents) < 0.000001;
}

export function validateOrders(value: unknown) {
  return validateArray(value, isOrder, (order) => order.orderId);
}
