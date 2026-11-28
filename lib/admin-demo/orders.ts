import {
  ADMIN_ORDER_STATUSES,
  type AdminOrder,
  type AdminOrderStatus,
} from "@/data/admin-demo";
import { adminOrderStatusLabels } from "./labels";
import type {
  AdminOrderFilters,
  AdminOrderMutation,
} from "./types";

const orderTransitions: Record<AdminOrderStatus, readonly AdminOrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function getAdminOrderTransitions(
  status: AdminOrderStatus,
): AdminOrderStatus[] {
  return [...orderTransitions[status]];
}

export function canTransitionAdminOrderStatus(
  from: AdminOrderStatus,
  to: AdminOrderStatus,
): boolean {
  return orderTransitions[from].includes(to);
}

export function updateAdminOrderStatus(
  orders: AdminOrder[],
  orderNumber: string,
  nextStatus: AdminOrderStatus,
  now = new Date().toISOString(),
): AdminOrderMutation {
  const existing = orders.find((order) => order.orderNumber === orderNumber);
  if (!existing) {
    return { ok: false, message: "That demo order could not be found." };
  }
  if (existing.status === nextStatus) {
    return {
      ok: false,
      message: `Order is already ${adminOrderStatusLabels[nextStatus].toLowerCase()}.`,
    };
  }
  if (!canTransitionAdminOrderStatus(existing.status, nextStatus)) {
    return {
      ok: false,
      message: `A ${adminOrderStatusLabels[existing.status].toLowerCase()} order cannot move directly to ${adminOrderStatusLabels[nextStatus].toLowerCase()}.`,
    };
  }

  const order: AdminOrder = {
    ...existing,
    status: nextStatus,
    updatedAt: now,
  };

  return {
    ok: true,
    order,
    orders: orders.map((item) =>
      item.orderNumber === orderNumber ? order : item,
    ),
    message: `${order.orderNumber} is now ${adminOrderStatusLabels[nextStatus].toLowerCase()}.`,
  };
}

export function filterAdminOrders(
  orders: AdminOrder[],
  filters: AdminOrderFilters = {},
): AdminOrder[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const status = filters.status ?? "all";
  const source = filters.source ?? "all";
  const sort = filters.sort ?? "newest";

  return orders
    .filter((order) => {
      const matchesSearch =
        search.length === 0 ||
        order.orderNumber.toLowerCase().includes(search) ||
        order.customerName.toLowerCase().includes(search) ||
        order.customerId.toLowerCase().includes(search);
      const matchesStatus = status === "all" || order.status === status;
      const matchesSource = source === "all" || order.source === source;
      return matchesSearch && matchesStatus && matchesSource;
    })
    .sort((a, b) => {
      if (sort === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sort === "total-desc") return b.totalSatang - a.totalSatang;
      return (
        b.createdAt.localeCompare(a.createdAt) ||
        b.orderNumber.localeCompare(a.orderNumber)
      );
    });
}

export function isAdminOrderStatus(value: string): value is AdminOrderStatus {
  return ADMIN_ORDER_STATUSES.some((status) => status === value);
}
