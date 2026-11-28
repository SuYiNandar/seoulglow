"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useWishlistController } from "@/lib/wishlist/use-wishlist-controller";

type WishlistContextType = ReturnType<typeof useWishlistController>;

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const wishlist = useWishlistController();

  return (
    <WishlistContext.Provider value={wishlist}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
