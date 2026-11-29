"use client";

import { validateWishlist } from "@/lib/stored-data";
import { AUTH_CHANGE_EVENT, AUTH_CHANGE_KEY } from "@/lib/auth/auth-change";

type Snapshot = { wishlist: number[]; userId: string | null; isLoaded: boolean; error: string | null };
const empty: Snapshot = { wishlist: [], userId: null, isLoaded: false, error: null };

type WishlistResponse = { userId: string | null; wishlist: number[] };
function readResponse(value: unknown): WishlistResponse {
  if (!value || typeof value !== "object") throw new Error("Invalid wishlist response.");
  const body = value as Record<string, unknown>;
  const checked = validateWishlist(body.wishlist);
  if ((body.userId !== null && (typeof body.userId !== "string" || !body.userId)) || checked.invalid ||
      (body.userId === null && checked.data.length)) throw new Error("Invalid wishlist response.");
  return { userId: body.userId as string | null, wishlist: checked.data };
}

export function createAccountWishlistStore() {
  let snapshot = empty;
  let epoch = 0;
  let suspended = false;
  let loading: AbortController | null = null;
  let mutationPending = false;
  const listeners = new Set<() => void>();
  const emit = (next: Snapshot) => { snapshot = next; listeners.forEach(listener => listener()); };
  const invalidate = () => {
    epoch++;
    loading?.abort();
    emit({ ...empty });
  };

  async function refresh() {
    if (suspended) return;
    invalidate(); // Hide the previous identity before checking the current session.
    const ticket = epoch;
    const controller = new AbortController();
    loading = controller;
    try {
      const response = await fetch("/api/wishlist", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
      if (!response.ok) throw new Error("Could not load your wishlist. Try again.");
      const data = readResponse(await response.json());
      if (ticket === epoch) emit({ ...data, isLoaded: true, error: null });
    } catch {
      if (ticket === epoch && !controller.signal.aborted) {
        emit({ ...empty, isLoaded: true, error: "Could not load your wishlist. Try again." });
      }
    }
  }

  function authChange(pending: boolean) {
    suspended = pending;
    invalidate();
    if (!pending) void refresh();
  }
  const onAuthChange = (event: Event) => authChange((event as CustomEvent<{ pending: boolean }>).detail.pending);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== AUTH_CHANGE_KEY || !event.newValue) return;
    try {
      const signal = JSON.parse(event.newValue);
      if (typeof signal.pending === "boolean") authChange(signal.pending);
    } catch { /* Ignore malformed notifications; never read legacy favorites. */ }
  };
  const onFocus = () => { void refresh(); };

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (listeners.size === 1) {
      window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);
      window.addEventListener("storage", onStorage);
      window.addEventListener("focus", onFocus);
      void refresh();
    }
    return () => {
      listeners.delete(listener);
      if (!listeners.size) {
        window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("focus", onFocus);
        suspended = false;
        invalidate();
      }
    };
  }

  async function change(productId: number, action: "add" | "remove") {
    if (!snapshot.isLoaded || suspended || mutationPending) return false;
    if (!snapshot.userId) {
      emit({ ...snapshot, error: "Sign in to save your wishlist." });
      return false;
    }
    if (!Number.isSafeInteger(productId) || productId <= 0) return false;
    const ownerId = snapshot.userId;
    const ticket = ++epoch;
    loading?.abort();
    mutationPending = true;
    try {
      const response = await fetch("/api/wishlist", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, action, ownerId }),
      });
      if (!response.ok) throw new Error("Could not update your wishlist. Try again.");
      const data = readResponse(await response.json());
      if (ticket !== epoch) { if (!suspended) void refresh(); return false; }
      if (data.userId !== ownerId) { void refresh(); return false; }
      emit({ ...data, isLoaded: true, error: null });
      return true;
    } catch {
      if (ticket === epoch) {
        // Session may have expired or switched. Never leave stale account data visible.
        emit({ ...empty, isLoaded: true, error: "Wishlist update was not confirmed. Reload before retrying." });
      }
      return false;
    } finally {
      mutationPending = false;
    }
  }

  return { subscribe, getSnapshot: () => snapshot, getServerSnapshot: () => empty, refresh, change, authChange };
}

export const accountWishlistStore = createAccountWishlistStore();
