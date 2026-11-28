"use client";

import { createBrowserStore } from "../browser-store";
import { validateReviews } from "../stored-data";

const reviewStores = new Map<number, ReturnType<typeof createReviewStore>>();

function createReviewStore(productId: number) {
  return createBrowserStore(`seoulglow-reviews-${productId}`, "reviews", validateReviews);
}

export function getReviewStore(productId: number) {
  let store = reviewStores.get(productId);
  if (!store) {
    store = createReviewStore(productId);
    reviewStores.set(productId, store);
  }
  return store;
}
