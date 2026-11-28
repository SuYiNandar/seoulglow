"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useCartController } from "@/lib/cart/use-cart-controller";

type CartContextType = ReturnType<typeof useCartController>;

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useCartController();

  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
