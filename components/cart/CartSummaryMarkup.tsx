import Link from "next/link";

type CartSummaryMarkupProps = {
  totalItems: number;
  subtotal: number;
  loading: boolean;
  error: string | null;
  issue: string | null;
  hasRetiredProducts: boolean;
  onAcceptCurrentDetails: () => Promise<boolean>;
  onRetry: () => void | Promise<void>;
};

export function renderCartSummary({
  totalItems,
  subtotal,
  loading,
  error,
  issue,
  hasRetiredProducts,
  onAcceptCurrentDetails,
  onRetry,
}: CartSummaryMarkupProps) {
  return (
    <div className="h-fit rounded-2xl bg-white p-7 shadow-sm">
      <h2 className="text-xl font-bold text-[#29252A]">Order Summary</h2>
      <div className="mt-6 flex justify-between gap-4 text-gray-600">
        <span>Subtotal ({totalItems} items)</span>
        <span>฿{subtotal.toLocaleString()}</span>
      </div>
      <div className="mt-4 flex justify-between gap-4 text-gray-600">
        <span>Shipping</span>
        <span className="text-right text-sm">Not charged (demo)</span>
      </div>
      <div className="my-6 border-t border-pink-100" />
      <div className="flex justify-between text-lg font-bold text-[#29252A]">
        <span>Subtotal</span>
        <span>฿{subtotal.toLocaleString()}</span>
      </div>
      {loading || error || issue ? (
        <div className="mt-7 text-sm text-[#704A58]">
          <p role="status">
            {loading || error
              ? "We must verify the collection before checkout. Your saved cart is unchanged."
              : issue}
          </p>
          {issue && !hasRetiredProducts && (
            <button
              type="button"
              onClick={async () => {
                await onAcceptCurrentDetails();
                await onRetry();
              }}
              className="mt-3 min-h-11 rounded-full border border-[#C76E8B] px-4 py-2"
            >
              Accept current product details and prices
            </button>
          )}
        </div>
      ) : (
        <Link
          href="/checkout"
          className="mt-7 block w-full rounded-full bg-[#A94D6B] px-6 py-4 text-center font-semibold text-white transition hover:bg-[#943E59]"
        >
          Proceed to Checkout →
        </Link>
      )}
      <p className="mt-4 text-center text-xs text-gray-600">
        Academic demo store — No real payments.
      </p>
    </div>
  );
}
