"use client";

import { useRef, useState } from "react";
import { useCart } from "@/context/CartContext";

type Props = {
  product: {
    id: number;
    name: string;
    price: number;
  };
};

export default function AddToCartButton({ product }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  const { addToCart, isLoaded } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const adding = useRef(false);

  async function handleAddToCart() {
    if (!isLoaded || adding.current) return;
    adding.current = true;
    setIsAdding(true);
    setMessage("");
    try {
      if (await addToCart(product, quantity)) {
        setMessage(`${quantity} item(s) added to cart!`);
      }
    } finally {
      adding.current = false;
      setIsAdding(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-[132px_minmax(0,1fr)] sm:items-end">
      <div className="min-w-0">
        <p className="mb-2 text-xs font-medium text-gray-600">Quantity</p>
        <div role="group" aria-label="Product quantity" className="flex w-fit items-center rounded-xl border border-[#DFC7D0] bg-white">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={quantity === 1}
            onClick={() =>
              setQuantity((prev) => Math.max(1, prev - 1))
            }
            className="min-h-11 min-w-11 rounded-l-xl text-gray-700 hover:bg-[#FFF0F4] disabled:opacity-40"
          >
            −
          </button>
          <span className="min-w-10 text-center text-sm font-medium tabular-nums text-gray-800">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQuantity((prev) => prev + 1)}
            className="min-h-11 min-w-11 rounded-r-xl text-gray-700 hover:bg-[#FFF0F4]"
          >
            +
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={!isLoaded || isAdding}
        className="min-h-12 w-full min-w-0 rounded-xl bg-[#A94D6B] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#943E59] disabled:opacity-50"
      >
        Add to Cart — ฿{(product.price * quantity).toLocaleString()}
      </button>

      {message && (
        <p role="status" className="text-sm font-medium text-green-700 sm:col-span-2">
          ✓ {message}
        </p>
      )}
    </div>
  );
}
