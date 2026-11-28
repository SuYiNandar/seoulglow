import { isProductId, validateArray } from "./common";

export function validateWishlist(value: unknown) {
  return validateArray(value, (id): id is number => isProductId(id), (id) => id);
}
