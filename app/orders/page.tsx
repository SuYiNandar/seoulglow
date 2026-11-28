"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ordersStore, useStoredData } from "@/lib/stores";
import { renderOrderCard } from "@/components/orders/OrderCardMarkup";

export default function OrdersPage() {
  const { data: orders, isLoaded, error } = useStoredData(ordersStore);

  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-sm uppercase tracking-widest text-[#A94D6B]">
          Your Purchases
        </p>

        <h1 className="mt-3 font-serif text-4xl text-[#29252A]">
          Order History
        </h1>

        <p className="mt-3 text-gray-600">
          Demo orders saved in this browser only. They are not linked to your
          account or sent to Supabase.
        </p>

        {error && (
          <p role="alert" className="mt-6 text-sm text-red-600">
            {error}
          </p>
        )}

        {!isLoaded ? (
          <p className="mt-12 text-gray-600">Loading orders...</p>
        ) : orders.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white px-6 py-12 text-center shadow-sm">
            <div className="text-5xl">📦</div>

            <h2 className="mt-5 text-2xl font-semibold text-[#29252A]">
              No orders yet
            </h2>

            <p className="mt-3 text-gray-600">
              Your demo orders will appear here.
            </p>

            <Link
              href="/shop"
              className="mt-7 inline-block rounded-full bg-[#A94D6B] px-8 py-3 text-white"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {orders.map((order) => renderOrderCard(order))}
          </div>
        )}

        <Link
          href="/shop"
          className="mt-10 inline-block text-sm font-medium text-[#A94D6B] hover:underline"
        >
          ← Continue Shopping
        </Link>
      </section>
    </main>
  );
}
