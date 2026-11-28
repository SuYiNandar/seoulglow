import type { AdminReviewSort } from "@/lib/admin-demo";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminInputClass,
} from "@/components/admin/AdminUi";

type ReviewFiltersProps = {
  search: string;
  rating: number | "all";
  visibility: "all" | "visible" | "hidden";
  sort: AdminReviewSort;
  resultCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onRatingChange: (value: number | "all") => void;
  onVisibilityChange: (value: "all" | "visible" | "hidden") => void;
  onSortChange: (value: AdminReviewSort) => void;
  onClear: () => void;
};

export function renderReviewFilters({
  search,
  rating,
  visibility,
  sort,
  resultCount,
  totalCount,
  onSearchChange,
  onRatingChange,
  onVisibilityChange,
  onSortChange,
  onClear,
}: ReviewFiltersProps) {
  return (
    <section className={`${adminCardClass} p-4 sm:p-5`}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <label htmlFor="review-search" className="sr-only">
            Search reviews
          </label>
          <input
            id="review-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search author, product, or comment"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="review-rating-filter" className="sr-only">
            Filter by rating
          </label>
          <select
            id="review-rating-filter"
            value={rating}
            onChange={(event) =>
              onRatingChange(
                event.target.value === "all"
                  ? "all"
                  : Number(event.target.value),
              )
            }
            className={adminInputClass}
          >
            <option value="all">All ratings</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
        </div>
        <div>
          <label htmlFor="review-visibility-filter" className="sr-only">
            Filter by visibility
          </label>
          <select
            id="review-visibility-filter"
            value={visibility}
            onChange={(event) =>
              onVisibilityChange(
                event.target.value as "all" | "visible" | "hidden",
              )
            }
            className={adminInputClass}
          >
            <option value="all">All visibility</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </div>
        <div>
          <label htmlFor="review-sort" className="sr-only">
            Sort reviews
          </label>
          <select
            id="review-sort"
            value={sort}
            onChange={(event) =>
              onSortChange(event.target.value as AdminReviewSort)
            }
            className={adminInputClass}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="rating-desc">Highest rated</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#7B6C67]">
        <p role="status" aria-live="polite">
          Showing {resultCount} of {totalCount} reviews
        </p>
        <button type="button" onClick={onClear} className={adminGhostButtonClass}>
          Clear filters
        </button>
      </div>
    </section>
  );
}
