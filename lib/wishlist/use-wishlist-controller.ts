"use client";

import { useState } from "react";
import { wishlistStore, useStoredData } from "@/lib/stores";
import { fetchActiveProducts } from "@/lib/catalog/client";
import { isProductId } from "@/lib/stored-data";

export function useWishlistController() {
  const { data: wishlist, isLoaded, error } = useStoredData(wishlistStore);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  async function toggleWishlist(id: number) {
    setCatalogError(null);
    try {
      const removing = wishlistStore.getSnapshot().data.includes(id);
      if (!removing && !(await fetchActiveProducts()).some((product) => product.id === id)) {
        throw new Error("This product is no longer available.");
      }
      return await wishlistStore.update((current) => {
        if (removing) return current.filter((itemId) => itemId !== id);
        if (!isProductId(id)) throw new Error("This product is not in the catalog.");
        return current.includes(id)
          ? current.filter((itemId) => itemId !== id)
          : [...current, id];
      });
    } catch (cause) {
      setCatalogError(
        cause instanceof Error
          ? cause.message
          : "Could not check product availability. Please try again.",
      );
      return false;
    }
  }

  function isInWishlist(id: number) {
    return wishlist.includes(id);
  }

  function removeFromWishlist(id: number) {
    return wishlistStore.update((current) => current.filter((itemId) => itemId !== id));
  }

  return {
    wishlist,
    isLoaded,
    error: catalogError || error,
    toggleWishlist,
    isInWishlist,
    removeFromWishlist,
  };
}
