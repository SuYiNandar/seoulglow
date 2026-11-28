import type { OrderItem } from "@/data/orders";
import type { Validation } from "./types";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isDate(value: unknown): value is string {
  return isText(value) && Number.isFinite(Date.parse(value));
}

export function isQuantity(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function isProductId(value: unknown): value is number {
  return isQuantity(value);
}

export function isOrderItem(value: unknown): value is OrderItem {
  return isRecord(value) && isQuantity(value.id) && isText(value.name) &&
    typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0 &&
    isQuantity(value.quantity) &&
    Math.abs(value.price * 100 - Math.round(value.price * 100)) < 0.000001 &&
    Number.isSafeInteger(Math.round(value.price * 100) * value.quantity);
}

export function validateArray<T>(
  value: unknown,
  valid: (entry: unknown) => entry is T,
  id: (entry: T) => string | number,
): Validation<T> {
  if (!Array.isArray(value)) return { data: [], invalid: true };
  const seen = new Set<string | number>();
  const data = value.filter((entry): entry is T => {
    if (!valid(entry) || seen.has(id(entry))) return false;
    seen.add(id(entry));
    return true;
  });
  return { data, invalid: data.length !== value.length };
}
