"use client";

import { useState } from "react";
import { useAdminDemo } from "@/context/AdminDemoContext";
import type { AdminOrderSource, AdminOrderStatus } from "@/data/admin-demo";
import {
  filterAdminOrders,
  formatSatang,
  type AdminOrderSort,
} from "@/lib/admin-demo";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminStatCard,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import OrderDialog from "@/components/admin/orders/OrderDialog";
import { renderOrderCatalog } from "@/components/admin/orders/OrderCatalog";
import { renderOrderFilters } from "@/components/admin/orders/OrderFilters";

export default function AdminOrders() {
  const { orders } = useAdminDemo();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminOrderStatus | "all">("all");
  const [source, setSource] = useState<AdminOrderSource | "all">("all");
  const [sort, setSort] = useState<AdminOrderSort>("newest");
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);

  const filtered = filterAdminOrders(orders, {
    search,
    status,
    source,
    sort,
  });
  const selected =
    orders.find((order) => order.orderNumber === selectedOrder) ?? null;
  const pendingCount = orders.filter(
    (order) => order.status === "pending",
  ).length;
  const deliveredCount = orders.filter(
    (order) => order.status === "delivered",
  ).length;
  const revenueSatang = orders
    .filter((order) => order.status !== "cancelled")
    .reduce((total, order) => total + order.totalSatang, 0);

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setSource("all");
    setSort("newest");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Fulfilment"
        title="Orders"
        description="Review simulated orders, inspect line items, and advance each order through a limited demo status flow."
      />

      <section
        aria-label="Order metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="All orders"
          value={String(orders.length)}
          detail="Web demo and legacy import records"
        />
        <AdminStatCard
          label="Pending"
          value={String(pendingCount)}
          detail="Awaiting confirmation"
          tone="sand"
        />
        <AdminStatCard
          label="Delivered"
          value={String(deliveredCount)}
          detail="Completed demo orders"
          tone="sage"
        />
        <AdminStatCard
          label="Non-cancelled value"
          value={formatSatang(revenueSatang)}
          detail="Simulated merchandise total"
          tone="plum"
        />
      </section>

      {renderOrderFilters({
        search,
        status,
        source,
        sort,
        resultCount: filtered.length,
        totalCount: orders.length,
        onSearchChange: setSearch,
        onStatusChange: setStatus,
        onSourceChange: setSource,
        onSortChange: setSort,
        onClear: clearFilters,
      })}

      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No matching orders"
          description="Try another order number, customer, status, or source."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className={adminSecondaryButtonClass}
            >
              Reset filters
            </button>
          }
        />
      ) : (
        renderOrderCatalog({
          orders: filtered,
          onOpen: setSelectedOrder,
        })
      )}

      {selected ? (
        <OrderDialog
          key={selected.orderNumber}
          order={selected}
          onClose={() => setSelectedOrder(null)}
        />
      ) : null}
    </div>
  );
}
