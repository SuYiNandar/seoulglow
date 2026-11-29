"use client";

import { useState } from "react";
import { useReviews } from "@/lib/reviews/use-admin-reviews";
import {
  filterAdminReviews,
  getAdminReviewMetrics,
  type AdminReviewSort,
} from "@/lib/admin-demo";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminStatCard,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import ReviewDialog from "@/components/admin/reviews/ReviewDialog";
import { renderReviewCatalog } from "@/components/admin/reviews/ReviewCatalog";
import { renderReviewFilters } from "@/components/admin/reviews/ReviewFilters";

export default function AdminReviews() {
  const { reviews, loading, error, reload } = useReviews();
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState<number | "all">("all");
  const [visibility, setVisibility] = useState<
    "all" | "visible" | "hidden"
  >("all");
  const [sort, setSort] = useState<AdminReviewSort>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = filterAdminReviews(reviews, {
    search,
    rating,
    visibility,
    sort,
  });
  const selected = !loading && !error ? reviews.find((review) => review.id === selectedId) : null;
  const metrics = getAdminReviewMetrics(reviews);

  function clearFilters() {
    setSearch("");
    setRating("all");
    setVisibility("all");
    setSort("newest");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Moderation"
        title="Reviews"
        description="Shared customer feedback and labelled sample reviews. This directory is read-only; visibility changes require separately approved database permissions."
      />

      <section
        aria-label="Review metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Reviews"
          value={loading || error ? "—" : String(metrics.reviewCount)}
          detail="Database reviews and labelled samples"
        />
        <AdminStatCard
          label="Visible"
          value={loading || error ? "—" : String(metrics.visibleCount)}
          detail="Visible feedback, including labelled samples"
          tone="sage"
        />
        <AdminStatCard
          label="Hidden"
          value={loading || error ? "—" : String(metrics.hiddenCount)}
          detail="Hidden from the public product feed"
          tone="sand"
        />
        <AdminStatCard
          label="Average rating"
          value={loading || error ? "—" : metrics.averageRating.toFixed(1)}
          detail={`${metrics.lowRatingCount} reviews rated 2 or lower`}
          tone="plum"
        />
      </section>

      {renderReviewFilters({
        search,
        rating,
        visibility,
        sort,
        resultCount: filtered.length,
        totalCount: reviews.length,
        onSearchChange: setSearch,
        onRatingChange: setRating,
        onVisibilityChange: setVisibility,
        onSortChange: setSort,
        onClear: clearFilters,
      })}

      {loading || error ? (
        <AdminEmptyState title={loading ? "Loading reviews" : "Reviews could not be loaded"}
          description={error ?? "Reading shared reviews…"}
          action={error ? <button type="button" onClick={reload} className={adminSecondaryButtonClass}>Try again</button> : undefined} />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No matching reviews"
          description="Try a different search, rating, or visibility setting."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className={adminSecondaryButtonClass}
            >
              Reset filters
            </button>
          }
        />
      ) : (
        renderReviewCatalog({
          reviews: filtered,
          onView: setSelectedId,
        })
      )}

      {selected ? (
        <ReviewDialog
          key={selected.id}
          review={selected}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </div>
  );
}
