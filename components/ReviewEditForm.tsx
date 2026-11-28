import type { FormEventHandler, Ref } from "react";
import { isValidReviewEdit, type Review, type ReviewChanges } from "@/lib/stored-data";

type ReviewEditFormProps = {
  productId: number;
  review: Review;
  changes: ReviewChanges;
  isSaving: boolean;
  hasConflict: boolean;
  error: string;
  commentRef: Ref<HTMLTextAreaElement>;
  onChange: (changes: ReviewChanges) => void;
  onSave: FormEventHandler<HTMLFormElement>;
  onCancel: () => void;
  onReload: () => void;
};

// The parent owns the draft and storage operations; this component only renders controls.
export default function ReviewEditForm({
  productId, review, changes, isSaving, hasConflict, error, commentRef,
  onChange, onSave, onCancel, onReload,
}: ReviewEditFormProps) {
  return (
    <form
      onSubmit={onSave}
      aria-label={`Edit review by ${review.name}`}
      className="mt-5 min-w-0 rounded-xl border border-[#E8D8DD] bg-[#FFF9F7] p-4"
    >
      <fieldset disabled={isSaving} className="min-w-0">
        <legend className="text-sm font-semibold text-[#29252A]">Edit rating</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`Rate ${star} out of 5 stars`}
              aria-pressed={changes.rating === star}
              onClick={() => onChange({ ...changes, rating: star })}
              className={`h-11 w-11 rounded-lg text-3xl focus-visible:outline-2 focus-visible:outline-[#C76E8B] ${
                star <= changes.rating ? "text-[#94651F]" : "text-gray-600"
              }`}
            >
              {star <= changes.rating ? "★" : "☆"}
            </button>
          ))}
        </div>
      </fieldset>
      <label
        htmlFor={`edit-review-comment-${productId}-${review.id}`}
        className="mt-4 block text-sm font-medium text-gray-700"
      >
        Edit comment
      </label>
      <textarea
        ref={commentRef}
        id={`edit-review-comment-${productId}-${review.id}`}
        value={changes.comment}
        onChange={(event) => onChange({ ...changes, comment: event.target.value })}
        required
        maxLength={1000}
        rows={4}
        disabled={isSaving}
        aria-describedby={`edit-review-help-${productId}-${review.id}${error ? ` edit-review-error-${productId}-${review.id}` : ""}`}
        className="mt-2 w-full min-w-0 resize-y rounded-xl border border-[#E8D8DD] bg-white px-4 py-3 text-gray-800 focus:border-[#C76E8B] focus:outline-none"
      />
      <p id={`edit-review-help-${productId}-${review.id}`} className="mt-2 text-xs text-gray-600">
        Enter 1 to 1,000 characters. Your name and original review date stay the same.
      </p>
      {error && (
        <p id={`edit-review-error-${productId}-${review.id}`} role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="submit"
          disabled={isSaving || !isValidReviewEdit(changes) || hasConflict}
          className="rounded-full bg-[#A94D6B] px-5 py-3 text-sm font-semibold text-white hover:bg-[#943E59] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save Changes
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          className="rounded-full border border-[#C76E8B] px-5 py-3 text-sm font-medium text-[#29252A] hover:bg-pink-50 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
      {error && (
        <div className="mt-4">
          <button
            type="button"
            disabled={isSaving}
            onClick={onReload}
            className="min-h-11 text-sm font-medium text-[#A94D6B] underline underline-offset-4 disabled:opacity-50"
          >
            Load latest version
          </button>
          <p className="mt-1 text-xs text-gray-600">This replaces your unsaved draft with the latest saved review.</p>
        </div>
      )}
    </form>
  );
}
