
"use client";

import { getReviewStore, useStoredData } from "@/lib/stores";
import { reviewSummary } from "@/lib/stored-data";

type ProductRatingProps = {
  productId: number;
};

export default function ProductRating({ productId }: ProductRatingProps) {
  const { data: reviews, isLoaded, error } = useStoredData(getReviewStore(productId));
  const { averageRating, reviewCount } = reviewSummary(reviews);

  if (!isLoaded) {
    return (
      <div className="mt-3 h-5" aria-hidden="true" />
    );
  }

  if (error && reviewCount === 0) {
    return <p role="status" className="mt-3 text-xs text-red-600">{error}</p>;
  }

  if (reviewCount === 0) {
    return (
      <p className="mt-3 text-xs text-gray-600">
        No reviews yet
      </p>
    );
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {/* Stars */}
      <span
        className="text-sm tracking-wide text-[#E6AC49]"
        aria-label={`${averageRating.toFixed(1)} out of 5 stars`}
      >
        {"★".repeat(Math.round(averageRating))}

        <span className="text-gray-300">
          {"☆".repeat(
            5 - Math.round(averageRating)
          )}
        </span>
      </span>

      {/* Average Rating and Review Count */}
      <span className="text-xs text-gray-600">
        {averageRating.toFixed(1)} (
        {reviewCount}{" "}
        {reviewCount === 1
          ? "review"
          : "reviews"}
        )
      </span>
      {reviews.some(review => review.source === "demo") && <span className="text-xs text-gray-600">Includes demo reviews</span>}
      {error && <p role="status" className="w-full text-xs text-red-600">{error}</p>}
    </div>
  );
}
