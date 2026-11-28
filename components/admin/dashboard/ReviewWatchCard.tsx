import Link from "next/link";
import type { AdminReview } from "@/data/admin-demo";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  adminCardClass,
  adminGhostButtonClass,
} from "@/components/admin/AdminUi";

export default function ReviewWatchCard({
  reviews,
}: {
  reviews: AdminReview[];
}) {
  return (
    <section className={`${adminCardClass} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#332A2E]">
            Review watch
          </h2>
          <p className="mt-1 text-sm text-[#7B6C67]">
            Hidden or low-rated demo reviews.
          </p>
        </div>
        <Link href="/admin/reviews" className={adminGhostButtonClass}>
          Moderate
        </Link>
      </div>

      {reviews.length === 0 ? (
        <p className="mt-6 rounded-xl bg-[#F5F7F2] px-4 py-5 text-sm text-[#4D6958]">
          No hidden or low-rated reviews need attention.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-[#F0E6E1]">
          {reviews.map((review) => (
            <div key={review.id} className="py-3.5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-[#43353A]">
                  {review.authorName}
                </p>
                <AdminStatusBadge
                  status={review.isHidden ? "hidden" : "visible"}
                />
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#7B6C67]">
                {review.comment}
              </p>
              <p className="mt-1.5 text-[11px] font-medium text-[#9A6A4C]">
                {review.rating}/5 · {review.productName}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
