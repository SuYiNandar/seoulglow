"use client";

// Shared by checkout components in this tab. Web Locks extend this protection
// to other tabs on the same origin; localStorage alone cannot provide a lock.
let checkoutInProgress = false;

const busyMessage = "Another checkout is in progress. Wait for it to finish, then check Order History and your cart before trying again.";
const unsupportedWarning = "This browser cannot coordinate checkout across tabs. Use only one tab for checkout and check Order History before retrying.";

export async function withDemoCheckoutLock<T>(
  checkout: (warning: string) => Promise<T>,
): Promise<T> {
  if (checkoutInProgress) throw new Error(busyMessage);
  checkoutInProgress = true;
  try {
    if (typeof navigator !== "undefined" && navigator.locks) {
      // Do not queue a second purchase: the first might save its order but fail
      // to clear the cart. Hold this lock until BOTH operations have finished.
      return await navigator.locks.request(
        "seoulglow:checkout",
        { ifAvailable: true },
        async (lock) => {
          if (!lock) throw new Error(busyMessage);
          return checkout("");
        },
      );
    }
    return await checkout(unsupportedWarning);
  } finally {
    // Also release the same-tab guard after storage errors or lock rejection.
    checkoutInProgress = false;
  }
}
