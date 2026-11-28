import type { OrderItem } from "@/data/orders";

type CheckoutSummaryMarkupProps = {
  cart: OrderItem[];
  totalItems: number;
  subtotal: number;
  error: string;
  ordersError: string | null;
  hasFieldErrors: boolean;
  isPlacing: boolean;
};

export function renderCheckoutSummary({
  cart,
  totalItems,
  subtotal,
  error,
  ordersError,
  hasFieldErrors,
  isPlacing,
}: CheckoutSummaryMarkupProps) {
  return (
    <div className="min-w-0 h-fit rounded-2xl bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-xl font-semibold text-[#29252A]">Order Summary</h2>
      <div className="mt-6 space-y-4">
        {cart.map((item) => (
          <div key={item.id} className="flex justify-between gap-4 text-sm">
            <span className="min-w-0 break-words text-gray-600">
              {item.name} × {item.quantity}
            </span>
            <span className="shrink-0 font-medium text-[#29252A]">
              ฿{(item.price * item.quantity).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-6 border-t border-pink-100 pt-5">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Items</span>
          <span>{totalItems}</span>
        </div>
        <div className="mt-3 flex justify-between text-sm text-gray-600">
          <span>Shipping</span>
          <span>Not charged (demo)</span>
        </div>
        <div className="mt-5 flex justify-between border-t border-pink-100 pt-5 text-lg font-bold text-[#29252A]">
          <span>Total</span>
          <span>฿{subtotal.toLocaleString()}</span>
        </div>
      </div>

      {(error || ordersError) && (
        <p role="alert" className="mt-5 text-sm text-red-600">
          {error || ordersError}
        </p>
      )}

      {hasFieldErrors && (
        <p
          id="checkout-validation-summary"
          role="alert"
          className="mt-5 text-sm text-red-700"
        >
          Please correct the highlighted fields before placing your demo order.
        </p>
      )}
      <button
        type="submit"
        disabled={isPlacing || hasFieldErrors}
        aria-describedby={
          hasFieldErrors ? "checkout-validation-summary" : undefined
        }
        className="mt-7 w-full rounded-full bg-[#A94D6B] px-6 py-4 font-semibold text-white transition hover:bg-[#943E59] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPlacing ? "Saving demo order…" : "Place Demo Order"}
      </button>
      <p className="mt-4 text-center text-xs text-gray-600">
        Academic demo only. No real payment.
      </p>
    </div>
  );
}
