"use client";

import { useState } from "react";
import { cartStore, useStoredData } from "@/lib/stores";
import type { OrderItem } from "@/data/orders";
import type { Product } from "@/data/products";
import { fetchActiveProducts } from "@/lib/catalog/client";
import { isQuantity } from "@/lib/stored-data";

export type CartItem = OrderItem;
export type ProductInput = Pick<Product, "id" | "name" | "price">;
export type QuantityUpdate = number | ((current: number) => number);

export function useCartController() {
  const { data: cart, isLoaded, error } = useStoredData(cartStore);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  async function addToCart(product: ProductInput, quantity = 1) {
    setCatalogError(null);
    try {
      const products = await fetchActiveProducts();
      const catalogProduct = products.find((item) => item.id === product.id);
      if (!catalogProduct) throw new Error("This product is no longer available.");
      if (catalogProduct.name !== product.name || catalogProduct.price !== product.price) {
        throw new Error("Product details changed. Reload this page before adding it to your cart.");
      }
      return await cartStore.update((current) => {
        if (!catalogProduct || !isQuantity(quantity)) {
          throw new Error("Choose a valid product and whole-number quantity.");
        }
        const existing = current.find((item) => item.id === product.id);
        if (existing) {
          return current.map((item) => item.id === product.id
            ? {
                ...item,
                name: catalogProduct.name,
                price: catalogProduct.price,
                quantity: item.quantity + quantity,
              }
            : item);
        }
        return [...current, {
          id: catalogProduct.id,
          name: catalogProduct.name,
          price: catalogProduct.price,
          quantity,
        }];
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

  async function acceptCurrentDetails() {
    setCatalogError(null);
    try {
      const products = await fetchActiveProducts();
      return await cartStore.update((current) => current.map((item) => {
        const product = products.find((candidate) => candidate.id === item.id);
        return product ? { ...item, name: product.name, price: product.price } : item;
      }));
    } catch {
      setCatalogError("Could not load current product details. Your saved cart is unchanged.");
      return false;
    }
  }

  function removeFromCart(id: number) {
    return cartStore.update((current) => current.filter((item) => item.id !== id));
  }

  function updateQuantity(id: number, quantity: QuantityUpdate) {
    return cartStore.update((current) => current.map((item) => {
      if (item.id !== id) return item;
      const next = typeof quantity === "function" ? quantity(item.quantity) : quantity;
      if (!isQuantity(next)) throw new Error("Quantity must be a positive whole number.");
      return { ...item, quantity: next };
    }));
  }

  function clearCart(expectedCart?: CartItem[]) {
    return cartStore.update((current) => {
      if (expectedCart && JSON.stringify(current) !== JSON.stringify(expectedCart)) {
        throw new Error("Your cart changed during checkout and was left untouched. Review it before ordering again.");
      }
      return [];
    });
  }

  return {
    cart,
    isLoaded,
    error: catalogError || error,
    addToCart,
    removeFromCart,
    updateQuantity,
    acceptCurrentDetails,
    clearCart,
  };
}
