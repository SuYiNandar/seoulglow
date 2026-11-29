import type { AdminReview } from "@/data/admin-demo";
import type {
  AdminReviewFilters,
  AdminReviewMetrics,
  AdminReviewMutation,
} from "./types";

export function getAdminReviewMetrics(
  reviews: AdminReview[],
): AdminReviewMetrics {
  const hiddenCount = reviews.filter((review) => review.isHidden).length;
  const averageRating =
    reviews.length === 0
      ? 0
      : Math.round(
          (reviews.reduce((total, review) => total + review.rating, 0) /
            reviews.length) *
            10,
        ) / 10;

  return {
    reviewCount: reviews.length,
    hiddenCount,
    visibleCount: reviews.length - hiddenCount,
    averageRating,
    lowRatingCount: reviews.filter((review) => review.rating <= 2).length,
  };
}

export function filterAdminReviews<T extends AdminReview>(
  reviews: T[],
  filters: AdminReviewFilters = {},
): T[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const rating = filters.rating ?? "all";
  const visibility = filters.visibility ?? "all";
  const sort = filters.sort ?? "newest";

  return reviews
    .filter((review) => {
      const matchesSearch =
        search.length === 0 ||
        review.authorName.toLowerCase().includes(search) ||
        review.productName.toLowerCase().includes(search) ||
        review.comment.toLowerCase().includes(search);
      const matchesRating = rating === "all" || review.rating === rating;
      const matchesVisibility =
        visibility === "all" ||
        (visibility === "hidden" ? review.isHidden : !review.isHidden);
      return matchesSearch && matchesRating && matchesVisibility;
    })
    .sort((a, b) => {
      if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sort === "rating-desc") return b.rating - a.rating;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function updateAdminReviewVisibility(
  reviews: AdminReview[],
  id: string,
  isHidden: boolean,
): AdminReviewMutation {
  const existing = reviews.find((review) => review.id === id);
  if (!existing) {
    return { ok: false, message: "That demo review could not be found." };
  }
  if (existing.isHidden === isHidden) {
    return {
      ok: false,
      message: `Review is already ${isHidden ? "hidden" : "visible"}.`,
    };
  }

  const review: AdminReview = { ...existing, isHidden };
  return {
    ok: true,
    review,
    reviews: reviews.map((item) => (item.id === id ? review : item)),
    message: `${review.id} is now ${isHidden ? "hidden from" : "visible in"} the demo moderation view.`,
  };
}
