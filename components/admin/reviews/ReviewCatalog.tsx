import type { DirectoryReview } from "@/lib/reviews/shared";
import { formatAdminDate } from "@/lib/admin-demo";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import RatingStars from "@/components/admin/reviews/RatingStars";

type ReviewCatalogProps = {
  reviews: DirectoryReview[];
  onView: (id: string) => void;
};

export function renderReviewCatalog({ reviews, onView }: ReviewCatalogProps) {
  return (
    <>
      <section className={`${adminCardClass} hidden overflow-hidden md:block`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <caption className="sr-only">
              Shared reviews and labelled read-only samples
            </caption>
            <thead className="bg-[#FCF8F5] text-[10px] uppercase tracking-[0.14em] text-[#8A7872]">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Review
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Rating
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Visibility
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Date
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E6E1]">
              {reviews.map((review) => (
                <tr key={review.id} className="hover:bg-[#FDF9F7]">
                  <td className="max-w-xs px-5 py-4">
                    <p className="font-semibold text-[#43353A]">
                      {review.authorName}
                  {review.source === "demo" && <span className="ml-2 text-xs font-normal text-[#704A58]">Demo review</span>}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#7B6C67]">
                      {review.comment}
                    </p>
                  </td>
                  <td className="max-w-[220px] px-4 py-4">
                    <p className="break-words text-[#5C4A50]">
                      {review.productName}
                    </p>
                    <p className="mt-1 text-xs text-[#8A7872]">
                      #{review.productId}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <RatingStars rating={review.rating} />
                  </td>
                  <td className="px-4 py-4">
                    <AdminStatusBadge
                      status={review.isHidden ? "hidden" : "visible"}
                    />
                  </td>
                  <td className="px-4 py-4 text-[#7B6C67]">
                    {formatAdminDate(review.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onView(review.id)}
                      className={adminGhostButtonClass}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {reviews.map((review) => (
          <article key={review.id} className={`${adminCardClass} p-4`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#43353A]">
                  {review.authorName}
                  {review.source === "demo" && <span className="ml-2 text-xs font-normal text-[#704A58]">Demo review</span>}
                </p>
                <p className="mt-1 text-xs text-[#8A7872]">
                  {formatAdminDate(review.createdAt)}
                </p>
              </div>
              <AdminStatusBadge
                status={review.isHidden ? "hidden" : "visible"}
              />
            </div>
            <div className="mt-3">
              <RatingStars rating={review.rating} />
            </div>
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#5C4A50]">
              {review.comment}
            </p>
            <p className="mt-2 text-xs text-[#8A7872]">{review.productName}</p>
            <button
              type="button"
              onClick={() => onView(review.id)}
              className={`${adminSecondaryButtonClass} mt-3 w-full`}
            >
              Open review
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
