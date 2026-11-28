"use client";

import { useState } from "react";
import {
  useAdminDemo,
  type AdminActionResult,
} from "@/context/AdminDemoContext";
import type { AdminOrder, AdminOrderStatus } from "@/data/admin-demo";
import {
  adminOrderSourceLabels,
  adminOrderStatusLabels,
  formatAdminDateTime,
  formatSatang,
  getAdminOrderTransitions,
} from "@/lib/admin-demo";
import AdminDialog from "@/components/admin/AdminDialog";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  AdminFeedback,
  adminDangerButtonClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";

function transitionLabel(status: AdminOrderStatus) {
  if (status === "confirmed") return "Mark confirmed";
  if (status === "shipped") return "Mark shipped";
  if (status === "delivered") return "Mark delivered";
  if (status === "cancelled") return "Cancel order";
  return adminOrderStatusLabels[status];
}

type OrderDialogProps = {
  order: AdminOrder | null;
  onClose: () => void;
};

export default function OrderDialog({ order, onClose }: OrderDialogProps) {
  const { updateOrderStatus } = useAdminDemo();
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (!order) return null;

  const transitions = getAdminOrderTransitions(order.status);

  function apply(status: AdminOrderStatus) {
    if (status === "cancelled") {
      setConfirmCancel(true);
      return;
    }
    const result = updateOrderStatus(order!.orderNumber, status);
    setFeedback(result);
  }

  function confirmCancellation() {
    const result = updateOrderStatus(order!.orderNumber, "cancelled");
    setFeedback(result);
    if (result.ok) setConfirmCancel(false);
  }

  return (
    <AdminDialog
      open
      onClose={onClose}
      size="xl"
      title={order.orderNumber}
      description={`${formatAdminDateTime(order.createdAt)} · ${adminOrderSourceLabels[order.source]}`}
    >
      <div className="space-y-6">
        <AdminFeedback result={feedback} />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#EDE2DD] bg-[#FCF8F5] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Customer
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#43353A]">
              {order.customerName}
            </p>
            <p className="mt-1 text-xs text-[#8A7872]">{order.customerId}</p>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] bg-[#FCF8F5] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Status
            </p>
            <div className="mt-2">
              <AdminStatusBadge status={order.status} />
            </div>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] bg-[#FCF8F5] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Order total
            </p>
            <p className="mt-1.5 text-lg font-semibold tabular-nums text-[#5D3847]">
              {formatSatang(order.totalSatang)}
            </p>
            <p className="mt-1 text-xs text-[#8A7872]">
              {order.totalItems} {order.totalItems === 1 ? "item" : "items"}
            </p>
          </div>
        </div>

        <section>
          <h3 className="font-serif text-lg font-semibold text-[#332A2E]">
            Items
          </h3>
          <div className="mt-3 overflow-x-auto rounded-xl border border-[#EDE2DD]">
            <table className="w-full min-w-[560px] text-left text-sm">
              <caption className="sr-only">
                Items in {order.orderNumber}
              </caption>
              <thead className="bg-[#FCF8F5] text-[10px] uppercase tracking-[0.14em] text-[#8A7872]">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Qty
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Unit
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    Line total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E6E1]">
                {order.items.map((item) => (
                  <tr key={item.productId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#43353A]">{item.name}</p>
                      <p className="mt-1 text-xs text-[#8A7872]">
                        Product #{item.productId}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#5C4A50]">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-[#5C4A50]">
                      {formatSatang(item.unitPriceSatang)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#43353A]">
                      {formatSatang(item.lineTotalSatang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="ml-auto max-w-sm rounded-xl bg-[#FBF3EF] px-4 py-4 text-sm">
          <div className="flex justify-between gap-4 text-[#6D5A60]">
            <span>Subtotal</span>
            <span className="font-medium tabular-nums">
              {formatSatang(order.subtotalSatang)}
            </span>
          </div>
          <div className="mt-2 flex justify-between gap-4 text-[#6D5A60]">
            <span>Shipping</span>
            <span className="font-medium tabular-nums">
              {order.shippingSatang === 0
                ? "Free"
                : formatSatang(order.shippingSatang)}
            </span>
          </div>
          <div className="mt-3 flex justify-between gap-4 border-t border-[#E7D8D1] pt-3 font-semibold text-[#3D3035]">
            <span>Total</span>
            <span className="tabular-nums">
              {formatSatang(order.totalSatang)}
            </span>
          </div>
        </div>

        <section className="rounded-xl border border-[#EDE2DD] px-4 py-4">
          <h3 className="font-serif text-lg font-semibold text-[#332A2E]">
            Demo status controls
          </h3>
          <p className="mt-1 text-sm leading-6 text-[#7B6C67]">
            Only the next valid transition is offered. Nothing is saved outside
            this browser session.
          </p>
          {transitions.length === 0 ? (
            <p className="mt-4 rounded-lg bg-[#F5F7F2] px-3 py-2.5 text-sm text-[#4D6958]">
              This demo order has reached a final state.
            </p>
          ) : confirmCancel ? (
            <div className="mt-4 rounded-xl border border-[#E8BBB6] bg-[#FFF5F4] px-4 py-3">
              <p className="text-sm font-semibold text-[#8E3731]">
                Cancel {order.orderNumber}?
              </p>
              <p className="mt-1 text-xs leading-5 text-[#8B5D58]">
                Cancellation cannot be undone in this demo session.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className={adminSecondaryButtonClass}
                >
                  Keep order
                </button>
                <button
                  type="button"
                  onClick={confirmCancellation}
                  className={adminDangerButtonClass}
                >
                  Confirm cancellation
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {transitions.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => apply(status)}
                  className={
                    status === "cancelled"
                      ? adminDangerButtonClass
                      : adminPrimaryButtonClass
                  }
                >
                  {transitionLabel(status)}
                </button>
              ))}
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-[#8A7872]">
          Simulated order record. No customer contact, payment, or shipping
          integration is connected.
        </p>
      </div>
    </AdminDialog>
  );
}
