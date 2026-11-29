import { sameReview, type Review, type ReviewChanges } from "@/lib/stored-data";

export type ReviewEditor = ReviewChanges & { productId: number; ownerId?: string | null; original: Review };

export const EDIT_VALIDATION_ERROR =
  "Choose a rating from 1 to 5 and enter a comment of 1 to 1,000 characters.";

export const EDIT_DELETED_ERROR =
  "This review was deleted in another tab. Your draft has not been saved. Cancel to close it.";

export const EDIT_CHANGED_ERROR =
  "This review changed in another tab. Load the latest version before editing again.";

export function getNewReviewError(name: string, rating: number, comment: string): string {
  if (!name.trim() || !comment.trim() || name.trim().length > 60 ||
    comment.trim().length > 1000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return "Enter your name, a review, and a whole-number rating from 1 to 5.";
  }
  return "";
}

export function buildReview(
  name: string,
  rating: number,
  comment: string,
  id: string,
  date: string,
): Review {
  return {
    id,
    name: name.trim(),
    rating,
    comment: comment.trim(),
    date,
  };
}

export function getEditConflict(
  activeEditor: ReviewEditor | null,
  latestEditedReview: Review | undefined,
): string {
  if (!activeEditor) return "";
  if (!latestEditedReview) return EDIT_DELETED_ERROR;
  if (!sameReview(latestEditedReview, activeEditor.original)) return EDIT_CHANGED_ERROR;
  return "";
}

export function getDisplayedReviews(
  reviews: Review[],
  activeEditor: ReviewEditor | null,
  latestEditedReview: Review | undefined,
): Review[] {
  // Keep a deleted review's editor visible so the draft and explanation do not disappear.
  // This display-only copy is never used to restore a deleted review to storage.
  return activeEditor && !latestEditedReview
    ? [...reviews, activeEditor.original]
    : reviews;
}
