"use client";

import { useState } from "react";
import {
  useAdminDemo,
  type AdminActionResult,
} from "@/context/AdminDemoContext";
import type { AdminCustomerStatus } from "@/data/admin-demo";
import {
  formatAdminDate,
  formatSatang,
  type AdminCustomerSummary,
} from "@/lib/admin-demo";
import AdminDialog from "@/components/admin/AdminDialog";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  AdminFeedback,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import { initials } from "@/components/admin/customers/initials";

type CustomerDialogProps = {
  customer: AdminCustomerSummary | null;
  onClose: () => void;
};

export default function CustomerDialog({
  customer,
  onClose,
}: CustomerDialogProps) {
  const { orders, updateCustomerStatus } = useAdminDemo();
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);

  if (!customer) return null;

  const customerOrders = orders
    .filter((order) => order.customerId === customer.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);

  function toggleStatus() {
    const next: AdminCustomerStatus =
      customer!.status === "active" ? "inactive" : "active";
    setFeedback(updateCustomerStatus(customer!.id, next));
  }

  return (
    <AdminDialog
      open
      onClose={onClose}
      title={customer.name}
      description={`Demo profile ${customer.id} · Joined ${formatAdminDate(customer.joinedAt)}`}
    >
      <div className="space-y-6">
        <AdminFeedback result={feedback} />

        <div className="flex flex-col gap-4 rounded-2xl bg-[#FBF4F1] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8CDD5] text-base font-semibold text-[#6E3D4F]">
              {initials(customer.name)}
            </span>
            <div className="min-w-0">
              <p className="break-all text-sm font-semibold text-[#43353A]">
                {customer.email}
              </p>
              <div className="mt-2">
                <AdminStatusBadge status={customer.status} />
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleStatus}
            className={adminSecondaryButtonClass}
          >
            Mark {customer.status === "active" ? "inactive" : "active"}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Orders
            </p>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-[#43353A]">
              {customer.orderCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Lifetime value
            </p>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-[#5D3847]">
              {formatSatang(customer.spentSatang)}
            </p>
          </div>
          <div className="rounded-xl border border-[#EDE2DD] px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
              Last order
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#43353A]">
              {customer.lastOrderAt
                ? formatAdminDate(customer.lastOrderAt)
                : "No orders"}
            </p>
          </div>
        </div>

        <section>
          <h3 className="font-serif text-lg font-semibold text-[#332A2E]">
            Recent demo orders
          </h3>
          {customerOrders.length === 0 ? (
            <p className="mt-3 rounded-xl bg-[#FBF6F3] px-4 py-4 text-sm text-[#7B6C67]">
              This customer has no orders in the demo records.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#F0E6E1] rounded-xl border border-[#EDE2DD]">
              {customerOrders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold text-[#43353A]">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 text-xs text-[#8A7872]">
                      {formatAdminDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 sm:justify-end">
                    <AdminStatusBadge status={order.status} />
                    <span className="text-sm font-semibold tabular-nums text-[#43353A]">
                      {formatSatang(order.totalSatang)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="rounded-xl bg-[#FAF3EF] px-4 py-3 text-xs leading-5 text-[#806B63]">
          This is a fictional demo profile with an invalid demo email. No phone
          number, postal address, payment data, or real account is included.
        </p>
      </div>
    </AdminDialog>
  );
}
