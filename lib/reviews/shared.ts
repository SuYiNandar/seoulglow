import { adminDemoReviews } from "@/data/admin-demo/reviews";
import type { AdminReview } from "@/data/admin-demo";
import type { Review } from "@/lib/stored-data";

export type DirectoryReview = AdminReview & { source: "demo" | "database" };
export function demoReviews(productId?: number): DirectoryReview[] {
  return adminDemoReviews.filter(review => productId === undefined || review.productId === productId)
    .map(review => ({ ...review, source: "demo" }));
}
export function demoForProduct(productId: number, productName: string): DirectoryReview[] {
  const existing = demoReviews(productId);
  if (existing.length) return existing; // Preserve explicitly hidden samples.
  return [{ id: `DEMO-${productId}-EXAMPLE`, productId, productName, authorName: "Demo Reviewer",
    rating: 4, comment: "Sample review for demonstration only. This is not a real purchase or customer experience.",
    createdAt: "2026-11-30T00:00:00.000Z", isHidden: false, source: "demo" }];
}
export function publicDemoReviews(productId: number, productName: string): Review[] {
  return demoForProduct(productId, productName).filter(review => !review.isHidden).map(review => ({
    id: review.id, name: review.authorName, rating: review.rating, comment: review.comment,
    date: review.createdAt, source: "demo", canEdit: false, isHidden: false,
  }));
}
