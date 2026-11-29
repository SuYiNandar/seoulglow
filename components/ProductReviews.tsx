"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import ReviewEditForm from "@/components/ReviewEditForm";
import {
  buildReview,
  EDIT_DELETED_ERROR,
  EDIT_VALIDATION_ERROR,
  getDisplayedReviews,
  getEditConflict,
  getNewReviewError,
  type ReviewEditor,
} from "@/lib/reviews/review-state";
import { getReviewStore, useStoredData } from "@/lib/stores";
import {
  applyReviewEdit,
  isValidReviewEdit,
  reviewSummary,
  type Review,
} from "@/lib/stored-data";

type ProductReviewsProps = {
  productId: number;
};

export default function ProductReviews({
  productId,
}: ProductReviewsProps) {
  const store = getReviewStore(productId);
  const { data: reviews, isLoaded, error: storageError } = useStoredData(store);
  const { averageRating, reviewCount } = reviewSummary(reviews);
  const account = store.getSnapshot();
  const accountAware = account.viewerId !== undefined;
  const [draftOwner, setDraftOwner] = useState(account.viewerId);
  const [name, setName] = useState("");
  const authorName = accountAware ? account.viewerName ?? "" : name;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const saving = useRef(false);
  const [editor, setEditor] = useState<ReviewEditor | null>(null);
  const [editError, setEditError] = useState("");
  const [notice, setNotice] = useState("");
  const editCommentRef = useRef<HTMLTextAreaElement | null>(null);
  // Reset private drafts when identity changes; React rerenders before committing the UI.
  if (accountAware && draftOwner !== account.viewerId) {
    setDraftOwner(account.viewerId); setName(""); setRating(5); setComment("");
    setEditor(null); setEditError(""); setError(""); setNotice("");
  }
  const activeEditor = editor?.productId === productId && (!accountAware || (isLoaded && editor.ownerId === account.viewerId)) ? editor : null;
  const editingId = activeEditor?.original.id;
  useEffect(() => {
    if (editingId) editCommentRef.current?.focus();
  }, [editingId, productId]);
  const latestEditedReview = activeEditor
    ? reviews.find((review) => review.id === activeEditor.original.id)
    : undefined;
  const editConflict = getEditConflict(activeEditor, latestEditedReview);
  const displayedReviews = getDisplayedReviews(reviews, activeEditor, latestEditedReview);

  function startEditing(review: Review) {
    if (saving.current || activeEditor || review.source === "demo" || review.canEdit === false) return;
    setEditor({ productId, ownerId: account.viewerId, original: { ...review }, rating: review.rating, comment: review.comment });
    setEditError("");
    setNotice("");
  }

  function cancelEditing() {
    if (saving.current) return;
    setEditor(null);
    setEditError("");
    setNotice("");
  }

  async function loadLatestReview() {
    if (!activeEditor || saving.current) return;
    await store.refresh();
    const snapshot = store.getSnapshot();
    if (snapshot.error) {
      setEditError(snapshot.error);
      return;
    }
    const latest = snapshot.data.find((review) => review.id === activeEditor.original.id);
    if (!latest) {
      setEditError(EDIT_DELETED_ERROR);
      return;
    }
    setEditor({ productId, ownerId: account.viewerId, original: { ...latest }, rating: latest.rating, comment: latest.comment });
    setEditError("");
    setNotice("");
  }

  async function saveEditing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeEditor || saving.current) return;
    if (!isValidReviewEdit(activeEditor)) {
      setEditError(EDIT_VALIDATION_ERROR);
      return;
    }
    saving.current = true;
    setIsSaving(true);
    setEditError("");
    setNotice("");
    try {
      const saved = await store.update((current) =>
        applyReviewEdit(current, activeEditor.original, activeEditor)
      );
      if (saved) {
        setEditor(null);
        setNotice("Review updated.");
      } else {
        setEditError(store.getSnapshot().error ?? "Could not save your changes. Your draft is still here; please try again.");
      }
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLoaded || saving.current) return;
    setNotice("");
    const newReviewError = accountAware
      ? (!account.viewerId || !authorName ? "Sign in to write a review." : !isValidReviewEdit({ rating, comment }) ? EDIT_VALIDATION_ERROR : "")
      : getNewReviewError(name, rating, comment);
    if (newReviewError) {
      setError(newReviewError);
      return;
    }

    saving.current = true;
    setIsSaving(true);
    setError("");
    try {
      const newReview = buildReview(
        authorName,
        rating,
        comment,
        crypto.randomUUID(),
        new Date().toISOString(),
      );
      if (await store.update((current) => [newReview, ...current])) {
        setName("");
        setRating(5);
        setComment("");
      }
    } catch {
      setError("Could not create your review. Please try again.");
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  async function handleDeleteReview(reviewId: string) {
    const target = reviews.find(review => review.id === reviewId);
    if (!target || target.source === "demo" || target.canEdit === false) return;
    if (saving.current || !window.confirm("Are you sure you want to delete this review?")) return;
    setNotice("");
    saving.current = true;
    setIsSaving(true);
    setError("");
    try {
      await store.update((current) => current.filter((review) => review.id !== reviewId));
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return (
    <section className="mt-16 border-t border-[#EEDFE3] pt-12">
      <div className="mb-8">
        <p className="text-sm uppercase tracking-widest text-[#A94D6B]">
          Customer Feedback
        </p>
        <h2 className="mt-2 font-serif text-3xl text-[#29252A]">
          Ratings & Reviews
        </h2>
        <p className="mt-3 text-sm text-gray-600">Customer reviews are shared across the store. Sample entries are labelled Demo review and are read-only. Reviews are not verified purchases.</p>

        {isLoaded && reviewCount > 0 && (
          <p className="mt-3 text-gray-600">
            <span className="font-semibold text-[#A94D6B]">
              ★ {averageRating.toFixed(1)} / 5
            </span>
            {" · "}
            {reviewCount} review(s)
            {reviews.some(review => review.source === "demo") && " · Includes labelled demo reviews"}
          </p>
        )}
      </div>

      {(error || storageError) && (
        <div className="mb-6">
          <p id={`review-error-${productId}`} role="alert" className="text-sm text-red-600">{error || storageError}</p>
          {storageError && <button type="button" onClick={() => { void store.refresh(); }} className="mt-2 min-h-11 text-sm text-[#704A58] underline">Reload reviews</button>}
        </div>
      )}
      {notice && <p role="status" className="mb-6 text-sm text-green-700">{notice}</p>}

      {accountAware && !account.viewerId && isLoaded && <p className="mb-4 text-sm text-[#704A58]"><Link href={`/login?next=/products/${productId}`} className="underline">Sign in</Link> to write a review.</p>}
      <div className="grid gap-10 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          aria-describedby={error || storageError ? `review-error-${productId}` : undefined}
          className="min-w-0 rounded-2xl border border-[#F0E4E7] bg-white p-6"
        >
          <h3 className="text-xl font-semibold text-[#29252A]">
            Write a Review
          </h3>
          <label
            htmlFor={`review-name-${productId}`}
            className="mt-6 block text-sm font-medium text-gray-700"
          >
            Your Name
          </label>
          <input
            id={`review-name-${productId}`}
            type="text"
            required
            maxLength={60}
            disabled={isSaving}
            value={accountAware && !isLoaded ? "" : authorName}
            readOnly={accountAware}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your name"
            className="mt-2 w-full rounded-xl border border-[#E8D8DD] px-4 py-3 outline-none focus:border-[#C76E8B]"
          />
          <p id={`review-rating-label-${productId}`} className="mt-5 text-sm font-medium text-gray-700">
            Your Rating
          </p>
          <div
            className="mt-2 flex flex-wrap gap-1"
            role="group"
            aria-labelledby={`review-rating-label-${productId}`}
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                disabled={isSaving}
                onClick={() => setRating(star)}
                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                aria-pressed={rating === star}
                className={`h-11 w-11 rounded-lg text-3xl transition hover:scale-110 ${
                  star <= rating ? "text-[#94651F]" : "text-gray-600"
                }`}
              >
                {star <= rating ? "★" : "☆"}
              </button>
            ))}
          </div>
          <label
            htmlFor={`review-comment-${productId}`}
            className="mt-5 block text-sm font-medium text-gray-700"
          >
            Your Review
          </label>
          <textarea
            id={`review-comment-${productId}`}
            required
            rows={4}
            maxLength={1000}
            disabled={isSaving}
            value={accountAware && !isLoaded ? "" : comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Share your experience with this product..."
            className="mt-2 w-full resize-y rounded-xl border border-[#E8D8DD] px-4 py-3 outline-none focus:border-[#C76E8B]"
          />
          <button
            type="submit"
            disabled={!isLoaded || isSaving || (accountAware && !account.viewerId)}
            className="mt-6 w-full rounded-full bg-[#A94D6B] px-6 py-3 font-semibold text-white transition hover:bg-[#943E59] disabled:opacity-50"
          >
            Submit Review
          </button>
        </form>
        <div className="min-w-0">
          <h3 className="text-xl font-semibold text-[#29252A]">
            Customer Reviews
          </h3>

          {!isLoaded ? (
            <p className="mt-5 text-gray-600">
              Loading reviews...
            </p>
          ) : displayedReviews.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-[#F0E4E7] bg-white p-8 text-center">
              <p className="text-gray-600">
                No reviews yet. Be the first to review!
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {displayedReviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-[#F0E4E7] bg-white p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h4 className="min-w-0 break-words font-semibold text-[#29252A]">
                      {review.name}
                    </h4>
                    <span className="shrink-0 text-xs text-gray-600">
                      {new Date(
                        review.date
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  {review.source === "demo" && <p className="mt-2 text-xs font-semibold text-[#704A58]">Demo review · sample feedback</p>}
                  {review.isHidden && <p className="mt-2 text-xs text-[#704A58]">Hidden from public · only you can see this review</p>}
                  <p
                    className="mt-2 text-lg text-[#E6AC49]"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {"★".repeat(review.rating)}

                    <span className="text-gray-300">
                      {"☆".repeat(5 - review.rating)}
                    </span>
                  </p>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-600">
                    {review.comment}
                  </p>

                  {activeEditor?.original.id === review.id && (
                    <ReviewEditForm
                      productId={productId}
                      review={review}
                      changes={activeEditor}
                      isSaving={isSaving}
                      hasConflict={Boolean(editConflict)}
                      error={editError || storageError || editConflict}
                      commentRef={editCommentRef}
                      onChange={(changes) => setEditor({ ...activeEditor, ...changes })}
                      onSave={saveEditing}
                      onCancel={cancelEditing}
                      onReload={loadLatestReview}
                    />
                  )}

                  {review.source !== "demo" && review.canEdit !== false && <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-[#F0E4E7] pt-4">
                    <button
                      type="button"
                      disabled={isSaving || Boolean(activeEditor)}
                      onClick={() => startEditing(review)}
                      aria-expanded={activeEditor?.original.id === review.id}
                      className="min-h-11 rounded-full border border-[#C76E8B] px-4 py-2 text-sm font-medium text-[#A94D6B] transition hover:bg-pink-50 disabled:opacity-50"
                    >
                      Edit Review
                    </button>
                    <button
                      type="button"
                      disabled={isSaving || Boolean(activeEditor)}
                      onClick={() =>
                        handleDeleteReview(review.id)
                      }
                      className="min-h-11 rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete Review
                    </button>
                  </div>}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
