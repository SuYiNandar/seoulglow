import { isDate, isRecord, isText, validateArray } from "./common";
import type { Review, ReviewChanges } from "./types";

function isReview(value: unknown): value is Review {
  return isRecord(value) && isText(value.id) && isText(value.name) &&
    isText(value.comment) && isDate(value.date) &&
    typeof value.rating === "number" && Number.isInteger(value.rating) &&
    value.rating >= 1 && value.rating <= 5;
}

export function validateReviews(value: unknown) {
  return validateArray(value, isReview, (review) => review.id);
}

export function isValidReviewEdit(changes: ReviewChanges) {
  return Number.isInteger(changes.rating) && changes.rating >= 1 && changes.rating <= 5 &&
    typeof changes.comment === "string" && changes.comment.trim().length > 0 &&
    changes.comment.trim().length <= 1000;
}

export function sameReview(first: Review, second: Review) {
  return first.id === second.id && first.name === second.name && first.date === second.date &&
    first.rating === second.rating && first.comment === second.comment;
}

// Run inside store.update against its latest snapshot. Shared writes also use server version checks.
// Never replace the entire saved list with the list captured when editing began.
export function applyReviewEdit(current: Review[], original: Review, changes: ReviewChanges): Review[] {
  if (!isValidReviewEdit(changes)) {
    throw new Error("Choose a rating from 1 to 5 and enter a comment of 1 to 1,000 characters.");
  }
  const latest = current.find((review) => review.id === original.id);
  if (!latest) {
    throw new Error("This review was deleted in another tab. Your draft was not saved. Cancel to close it.");
  }
  if (!sameReview(latest, original)) {
    throw new Error("This review changed in another tab. Your draft was not saved. Load the latest version before editing again.");
  }
  return current.map((review) => review.id === original.id
    ? { ...review, rating: changes.rating, comment: changes.comment.trim() }
    : review);
}

export function reviewSummary(reviews: Review[]) {
  reviews = reviews.filter(review => !review.isHidden);
  return {
    reviewCount: reviews.length,
    averageRating: reviews.length
      ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
      : 0,
  };
}
