"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AUTH_CHANGE_EVENT, AUTH_CHANGE_KEY } from "@/lib/auth/auth-change";
import type { DirectoryReview } from "./shared";
import { REVIEW_CHANGE_EVENT, REVIEW_CHANGE_KEY } from "./shared-store";

type ReviewDirectoryState = { reviews: DirectoryReview[]; loading: boolean; error: string | null };
const initial: ReviewDirectoryState = { reviews: [], loading: true, error: null };
function isReview(value: unknown): value is DirectoryReview {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return ["id", "authorName", "productName", "comment", "createdAt"].every(key => typeof row[key] === "string") &&
    typeof row.productId === "number" && Number.isSafeInteger(row.productId) && row.productId > 0 &&
    typeof row.rating === "number" && Number.isInteger(row.rating) && row.rating >= 1 && row.rating <= 5 &&
    typeof row.isHidden === "boolean" && (row.source === "demo" || row.source === "database");
}

export function useReviews() {
  const [state, setState] = useState<ReviewDirectoryState>(initial);
  const [revision, setRevision] = useState(0);
  const authPending = useRef(false);
  const reload = useCallback(() => {
    setState(initial);
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    void (async () => {
      if (authPending.current) return;
      try {
        const response = await fetch("/api/admin/reviews", {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok || body.ok !== true || !Array.isArray(body.reviews) || !body.reviews.every(isReview)) {
          throw new Error("Review request failed");
        }
        if (!cancelled) setState({ reviews: body.reviews, loading: false, error: null });
      } catch {
        if (!cancelled) setState({ reviews: [], loading: false, error: "Could not load customer profiles. Try again." });
      }
    })();
    const clearForAuth = (pending: boolean) => {
      authPending.current = pending;
      cancelled = true;
      controller.abort();
      setState(initial); // Never retain customer PII after an auth transition.
      if (!pending) reload();
    };
    const onAuth = (event: Event) => clearForAuth((event as CustomEvent<{ pending: boolean }>).detail.pending);
    const onStorage = (event: StorageEvent) => {
      if (event.key === REVIEW_CHANGE_KEY) { reload(); return; }
      if (event.key !== AUTH_CHANGE_KEY || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue);
        if (typeof value.pending === "boolean") clearForAuth(value.pending);
      } catch { /* Ignore malformed notifications. */ }
    };
    window.addEventListener("focus", reload);
    window.addEventListener(REVIEW_CHANGE_EVENT, reload);
    window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener("focus", reload);
      window.removeEventListener(REVIEW_CHANGE_EVENT, reload);
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [revision, reload]);

  return { ...state, reload };
}
