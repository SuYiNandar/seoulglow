import Link from "next/link";
import Navbar from "@/components/Navbar";
import type { DemoOrder } from "@/data/orders";

type OrderConfirmationMarkupProps = {
  order: DemoOrder;
  customerName: string;
  error: string;
  warning: string;
};

export function renderOrderConfirmation({
  order,
  customerName,
  error,
  warning,
}: OrderConfirmationMarkupProps) {
  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <section className="mx-auto max-w-2xl px-6 py-24">
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="mb-5 text-6xl">🎉</div>
          <h1 className="font-serif text-4xl text-[#29252A]">
            Demo Order Saved!
          </h1>
          <p className="mt-5 text-gray-600">Thank you, {customerName}!</p>
          <p role="status" className="mt-3 text-gray-600">
            Your demo order has been saved in this browser only.
          </p>
          <div className="mt-6 rounded-2xl bg-[#FFF9F7] p-5">
            <p className="text-sm text-gray-600">Demo Order Number</p>
            <p className="mt-2 break-all font-semibold text-[#29252A]">
              {order.orderId}
            </p>
            <p className="mt-4 text-lg font-bold text-[#A94D6B]">
              Total: ฿{order.total.toLocaleString()}
            </p>
          </div>
          <p className="mt-5 text-sm text-gray-600">
            This is an academic demonstration. No real payment was processed.
          </p>

          {error && (
            <p role="alert" className="mt-5 text-sm text-red-600">
              {error}
            </p>
          )}
          {warning && (
            <p role="status" className="mt-5 text-sm text-gray-600">
              {warning}
            </p>
          )}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/orders"
              className="rounded-full border border-[#C76E8B] px-7 py-3 font-semibold text-[#A94D6B] hover:bg-pink-50"
            >
              View Order History
            </Link>
            <Link
              href="/shop"
              className="rounded-full bg-[#A94D6B] px-7 py-3 font-semibold text-white hover:bg-[#943E59]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
