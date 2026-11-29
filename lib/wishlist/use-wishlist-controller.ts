"use client";

import { useSyncExternalStore } from "react";
import { accountWishlistStore } from "./account-wishlist-store";

export function useWishlistController() {
  const { wishlist, isLoaded, error } = useSyncExternalStore(
    accountWishlistStore.subscribe, accountWishlistStore.getSnapshot, accountWishlistStore.getServerSnapshot,
  );

  function toggleWishlist(id: number) {
    const current = accountWishlistStore.getSnapshot();
    return accountWishlistStore.change(id, current.wishlist.includes(id) ? "remove" : "add");
  }

  return {
    wishlist, isLoaded, error,
    toggleWishlist,
    isInWishlist: (id: number) => wishlist.includes(id),
    removeFromWishlist: (id: number) => accountWishlistStore.change(id, "remove"),
  };
}
