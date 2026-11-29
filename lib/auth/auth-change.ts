"use client";

export const AUTH_CHANGE_EVENT = "seoulglow-auth-change";
export const AUTH_CHANGE_KEY = "seoulglow-auth-change-signal";

// A non-sensitive notification, never a token or copied account data.
export function announceAuthChange(pending: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGE_EVENT, { detail: { pending } }));
  try {
    window.localStorage.setItem(AUTH_CHANGE_KEY, JSON.stringify({ pending, nonce: crypto.randomUUID() }));
  } catch {
    // Same-tab isolation must still work if browser storage is unavailable.
  }
}
