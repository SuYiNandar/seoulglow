"use client";

import { useState } from "react";
import {
  useAdminDemo,
  type AdminActionResult,
} from "@/context/AdminDemoContext";
import type { AdminReview } from "@/data/admin-demo";
import {
  formatAdminDate,
  formatAdminDateTime,
} from "@/lib/admin-demo";
import AdminDialog from "@/components/admin/AdminDialog";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  AdminFeedback,
  adminDangerButtonClass,
  adminPrimaryButtonClass,
} from "@/components/admin/AdminUi";
import RatingStars from "@/components/admin/reviews/RatingStars";

type ReviewDialogProps = {
  review: AdminReview | null;
  onClose: () => void;
};

export default function ReviewDialog({ review, onClose }: ReviewDialogProps) {
  const { updateReviewVisibility } = useAdminDemo();
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);

  if (!review) return null;

  function toggleVisibility() {
    setFeedback(updateReviewVisibility(review!.id, !review!.isHidden));
  }

  return (
    <AdminDialog
      open
      onClose={onClose}
      title={review.authorName}
      description={`${review.productName} · ${formatAdminDateTime(review.createdAt)}`}
    >
      <div className="space-y-6">
        <AdminFeedback result={feedback} />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FBF4F1] px-4 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Rating
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <RatingStars rating={review.rating} />
              <span className="text-sm font-semibold text-[#43353A]">
                {review.rating}/5
              </span>
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Visibility
            </p>
            <AdminStatusBadge status={review.isHidden ? "hidden" : "visible"} />
          </div>
        </div>

        <blockquote className="rounded-2xl border border-[#EDE2DD] bg-white px-5 py-5">
          <p className="text-base leading-7 text-[#4B3A40]">
            “{review.comment}”
          </p>
          <footer className="mt-3 text-xs text-[#8A7872]">
            {review.authorName} · Demo review {review.id}
          </footer>
        </blockquote>

        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Product
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#43353A]">
              {review.productName}
            </dd>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Product ID
            </dt>
            <dd className="mt-1.5 text-sm font-medium tabular-nums text-[#43353A]">
              #{review.productId}
            </dd>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Submitted
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#43353A]">
              {formatAdminDate(review.createdAt)}
            </dd>
          </div>
        </dl>

        <div className="flex flex-col gap-3 border-t border-[#EDE2DD] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-xs leading-5 text-[#7B6C67]">
            This moderation action only changes the admin demo session. It does
            not touch customer browser reviews or Supabase.
          </p>
          <button
            type="button"
            onClick={toggleVisibility}
            className={
              review.isHidden ? adminPrimaryButtonClass : adminDangerButtonClass
            }
          >
            {review.isHidden ? "Restore review" : "Hide review"}
          </button>
        </div>
      </div>
    </AdminDialog>
  );
}
