"use client";

import { useState } from "react";
import { useAdminDemo } from "@/context/AdminDemoContext";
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
  const { reviews } = useAdminDemo();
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
  const selected = reviews.find((review) => review.id === selectedId);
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
        description="Review fictional feedback, spot low ratings, and practice hiding or restoring reviews without changing storefront browser data."
      />

      <section
        aria-label="Review metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Reviews"
          value={String(metrics.reviewCount)}
          detail="Sample moderation records"
        />
        <AdminStatCard
          label="Visible"
          value={String(metrics.visibleCount)}
          detail="Shown as normal demo reviews"
          tone="sage"
        />
        <AdminStatCard
          label="Hidden"
          value={String(metrics.hiddenCount)}
          detail="Marked hidden in this demo session"
          tone="sand"
        />
        <AdminStatCard
          label="Average rating"
          value={metrics.averageRating.toFixed(1)}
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

      {filtered.length === 0 ? (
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
