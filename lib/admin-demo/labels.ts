import type {
  AdminCustomerStatus,
  AdminOrderSource,
  AdminOrderStatus,
  AdminProductStatus,
} from "@/data/admin-demo";

export const adminOrderStatusLabels: Record<AdminOrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const adminProductStatusLabels: Record<AdminProductStatus, string> = {
  active: "Active",
  draft: "Draft",
  retired: "Retired",
};

export const adminCustomerStatusLabels: Record<AdminCustomerStatus, string> = {
  active: "Active",
  inactive: "Inactive",
};

export const adminOrderSourceLabels: Record<AdminOrderSource, string> = {
  web_demo: "Web demo",
  legacy_import: "Legacy import",
};
