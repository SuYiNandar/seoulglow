"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { calculateCartTotals } from "@/lib/cart-totals";
import { withDemoCheckoutLock } from "@/lib/demo-checkout";
import {
  validateCheckout,
  type CustomerDetails,
} from "@/lib/checkout-validation";
import Navbar from "@/components/Navbar";
import { useCart } from "@/context/CartContext";
import type { DemoOrder } from "@/data/orders";
import { cartStore, ordersStore, useStoredData } from "@/lib/stores";
import { fetchActiveProducts } from "@/lib/catalog/client";
import { cartCatalogIssue } from "@/lib/catalog/products";
import { createDemoOrder } from "@/lib/checkout/order";
import {
  emptyCustomer,
  getFirstInvalidCustomerField,
} from "@/lib/checkout/fields";
import { renderCheckoutFields } from "@/components/checkout/CheckoutFieldsMarkup";
import { renderCheckoutSummary } from "@/components/checkout/CheckoutSummaryMarkup";
import { renderOrderConfirmation } from "@/components/checkout/OrderConfirmationMarkup";

export default function CheckoutPage() {
  const { cart, clearCart, isLoaded } = useCart();

  const [customer, setCustomer] = useState<CustomerDetails>(emptyCustomer);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const validation = validateCheckout(customer);
  const fieldErrors = hasSubmitted ? validation.errors : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const [confirmedOrder, setConfirmedOrder] = useState<DemoOrder | null>(null);

  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [isPlacing, setIsPlacing] = useState(false);
  const placing = useRef(false);
  const { error: ordersError } = useStoredData(ordersStore);

  const { totalItems, subtotal } = calculateCartTotals(cart);

  async function handlePlaceOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isLoaded || confirmedOrder || placing.current) return;
    setError("");
    setHasSubmitted(true);
    setCustomer(validation.values);
    const firstInvalid = getFirstInvalidCustomerField(validation.errors);
    if (firstInvalid) {
      e.currentTarget
        .querySelector<HTMLInputElement | HTMLTextAreaElement>(
          `[name="${firstInvalid}"]`,
        )
        ?.focus();
      return;
    }
    placing.current = true;
    setIsPlacing(true);
    let orderSaved = false;
    try {
      await withDemoCheckoutLock(async (coordinationWarning) => {
        setWarning(coordinationWarning);
        const latest = cartStore.getSnapshot();
        if (latest.error || latest.data.length === 0) {
          setError(
            latest.error ??
              "Your cart is empty. Check Order History if you checked out in another tab.",
          );
          return;
        }
        const currentProducts = await fetchActiveProducts();
        const issue = cartCatalogIssue(latest.data, currentProducts);
        if (issue) {
          setError(issue);
          return;
        }
        const newOrder = createDemoOrder(latest.data);

        if (!await ordersStore.update((current) => [newOrder, ...current])) return;
        orderSaved = true;

        setConfirmedOrder(newOrder);
        if (!await clearCart(newOrder.items)) {
          setError(
            "Your order was saved, but your cart could not be cleared. Review your cart before placing another order.",
          );
        }
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Could not create your demo order. Please try again.",
      );
    } finally {
      placing.current = orderSaved;
      setIsPlacing(false);
    }
  }

  if (!isLoaded) {
    return (
      <main className="min-h-screen bg-[#FFF9F7]">
        <Navbar />
        <div className="py-24 text-center text-gray-600">
          Loading checkout...
        </div>
      </main>
    );
  }

  if (confirmedOrder) {
    return renderOrderConfirmation({
      order: confirmedOrder,
      customerName: customer.fullName,
      error,
      warning,
    });
  }

  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-sm uppercase tracking-widest text-[#A94D6B]">
          Almost There
        </p>
        <h1 className="mt-3 font-serif text-4xl text-[#29252A]">Checkout</h1>
        <p className="mt-3 text-gray-600">
          Complete your information for a demo order saved only in this browser.
          No order is sent to Supabase or a seller.
        </p>
        {warning && (
          <p role="status" className="mt-3 text-sm text-gray-600">
            {warning}
          </p>
        )}
        {cart.length === 0 && error && (
          <p role="alert" className="mt-5 text-sm text-red-600">
            {error}
          </p>
        )}

        {cart.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-white px-6 py-12 text-center shadow-sm">
            <h2 className="text-2xl font-semibold text-[#29252A]">
              Your cart is empty
            </h2>
            <p className="mt-3 text-gray-600">
              Add products to your cart before checkout.
            </p>
            <Link
              href="/shop"
              className="mt-7 inline-block rounded-full bg-[#A94D6B] px-8 py-3 text-white"
            >
              Shop Products
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handlePlaceOrder}
            aria-busy={isPlacing}
            className="mt-10 grid gap-8 lg:grid-cols-3"
          >
            <div className="min-w-0 rounded-2xl bg-white p-5 shadow-sm sm:p-7 lg:col-span-2">
              <h2 className="text-xl font-semibold text-[#29252A]">
                Customer Information
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                All fields are required. These details are not saved with your
                demo order.
              </p>
              {renderCheckoutFields({
                customer,
                fieldErrors,
                isPlacing,
                onChange: (field, value) =>
                  setCustomer((current) => ({ ...current, [field]: value })),
                onBlur: (field) =>
                  setCustomer((current) => ({
                    ...current,
                    [field]: current[field].trim(),
                  })),
              })}
              <Link
                href="/cart"
                className="mt-8 inline-block text-sm font-medium text-[#A94D6B] hover:underline"
              >
                ← Back to Cart
              </Link>
            </div>
            {renderCheckoutSummary({
              cart,
              totalItems,
              subtotal,
              error,
              ordersError,
              hasFieldErrors,
              isPlacing,
            })}
          </form>
        )}
      </section>
    </main>
  );
}
