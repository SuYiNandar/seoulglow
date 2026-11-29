"use client";

import { validateReviews, type Review } from "@/lib/stored-data";
import { AUTH_CHANGE_EVENT, AUTH_CHANGE_KEY } from "@/lib/auth/auth-change";

export const REVIEW_CHANGE_EVENT = "seoulglow-reviews-changed";
export const REVIEW_CHANGE_KEY = "seoulglow-reviews-change-signal";
type Snapshot = { data: Review[]; isLoaded: boolean; error: string | null; viewerId: string | null; viewerName: string | null };
const initial: Snapshot = { data: [], isLoaded: false, error: null, viewerId: null, viewerName: null };

export function createSharedReviewStore(productId: number) {
  let snapshot = initial;
  let epoch = 0;
  let pending = false;
  let suspended = false;
  let controller: AbortController | null = null;
  const listeners = new Set<() => void>();
  const emit = (value: Snapshot) => { snapshot = value; listeners.forEach(listener => listener()); };
  async function refresh() {
    if (suspended) return;
    const ticket = ++epoch;
    controller?.abort(); controller = new AbortController();
    emit({ ...snapshot, data: [], isLoaded: false, error: null });
    try {
      const response = await fetch(`/api/reviews?productId=${productId}`, { credentials: "same-origin", cache: "no-store", signal: controller.signal });
      const body = await response.json();
      const checked = validateReviews(body.reviews);
      if (!response.ok || checked.invalid || (body.viewerId !== null && typeof body.viewerId !== "string") ||
          (body.viewerName !== null && typeof body.viewerName !== "string") ||
          checked.data.some(review => !["demo", "database"].includes(review.source ?? "") || typeof review.canEdit !== "boolean" || typeof review.isHidden !== "boolean" || (review.isHidden && !review.canEdit) ||
            (review.source === "demo" && (review.canEdit || review.isHidden)) ||
            (review.canEdit && (!body.viewerId || review.source !== "database" || typeof review.updatedAt !== "string")))) {
        throw new Error("Invalid review response");
      }
      if (ticket !== epoch) return;
      emit({ data: checked.data, viewerId: body.viewerId, viewerName: body.viewerName, isLoaded: true, error: null });
    } catch {
      if (ticket === epoch) emit({ ...initial, isLoaded: true, error: "Could not load reviews. Try again." });
    }
  }
  function authChange(waiting: boolean) {
    suspended = waiting; epoch++; controller?.abort(); emit({ ...initial });
    if (!waiting) void refresh();
  }
  const onAuth = (event: Event) => authChange((event as CustomEvent<{ pending: boolean }>).detail.pending);
  const onFocus = () => { void refresh(); };
  const onStorage = (event: StorageEvent) => {
    if (!event.newValue) return;
    try {
      const value = JSON.parse(event.newValue);
      if (event.key === AUTH_CHANGE_KEY && typeof value.pending === "boolean") authChange(value.pending);
      if (event.key === REVIEW_CHANGE_KEY && value.productId === productId) void refresh();
    } catch { /* Ignore malformed notifications. Legacy review storage is never read. */ }
  };
  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (listeners.size === 1) {
      window.addEventListener("focus", onFocus); window.addEventListener("storage", onStorage); window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
      void refresh();
    }
    return () => {
      listeners.delete(listener);
      if (!listeners.size) {
        window.removeEventListener("focus", onFocus); window.removeEventListener("storage", onStorage); window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
        epoch++; controller?.abort(); snapshot = initial; suspended = false;
      }
    };
  }
  async function update(change: (current: Review[]) => Review[]): Promise<boolean> {
    if (!snapshot.isLoaded || pending || suspended || snapshot.error) return false;
    if (!snapshot.viewerId) { emit({ ...snapshot, error: "Sign in to write a review." }); return false; }
    const before = snapshot.data;
    const ownerId = snapshot.viewerId;
    const ticket = ++epoch;
    controller?.abort();
    pending = true;
    try {
      const next = change(before);
      if (validateReviews(next).invalid) throw new Error("Invalid review changes.");
      const added = next.filter(row => !before.some(old => old.id === row.id));
      const removed = before.filter(row => !next.some(value => value.id === row.id));
      const edited = next.filter(row => before.some(old => old.id === row.id && JSON.stringify(old) !== JSON.stringify(row)));
      let body: Record<string, unknown>;
      if (added.length === 1 && !removed.length && !edited.length) {
        body = { action: "create", rating: added[0].rating, comment: added[0].comment };
      } else if (!added.length && removed.length + edited.length === 1) {
        const target = removed[0] ?? before.find(row => row.id === edited[0]?.id)!;
        if (target.source !== "database" || !target.canEdit || !target.updatedAt) throw new Error("Only your own reviews can be changed. Demo reviews are read-only.");
        body = { action: removed.length ? "delete" : "edit", id: target.id, updatedAt: target.updatedAt,
          rating: edited[0]?.rating, comment: edited[0]?.comment };
      } else throw new Error("Change one review at a time.");
      const response = await fetch("/api/reviews", { method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, ownerId, productId }) });
      const result = await response.json();
      if (ticket !== epoch) return false;
      if (!response.ok || result.ok !== true) {
        if (response.status === 401 || (response.status === 409 && result.error?.includes("account changed"))) authChange(false);
        throw new Error(typeof result.error === "string" ? result.error : "Review save was not confirmed.");
      }
      await refresh();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(REVIEW_CHANGE_EVENT));
        try { window.localStorage.setItem(REVIEW_CHANGE_KEY, JSON.stringify({ productId, nonce: crypto.randomUUID() })); } catch { /* Notifications are optional. */ }
      }
      return snapshot.viewerId === ownerId && !snapshot.error;
    } catch (error) {
      if (ticket === epoch) emit({ ...snapshot, error: error instanceof Error ? error.message : "Review change was not confirmed. Reload before retrying." });
      return false;
    } finally { pending = false; }
  }
  return { getSnapshot: () => snapshot, getServerSnapshot: () => initial, subscribe, refresh, update, authChange };
}
const stores = new Map<number, ReturnType<typeof createSharedReviewStore>>();
export function getSharedReviewStore(productId: number) {
  let store = stores.get(productId);
  if (!store) { store = createSharedReviewStore(productId); stores.set(productId, store); }
  return store;
}
