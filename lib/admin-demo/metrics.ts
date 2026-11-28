import type {
  AdminCustomer,
  AdminOrder,
  AdminOrderStatus,
  AdminProduct,
  AdminReview,
} from "@/data/admin-demo";
import type {
  AdminDashboardMetrics,
  AdminTopProduct,
} from "./types";

export function getTopAdminProducts(
  orders: AdminOrder[],
  limit = 5,
): AdminTopProduct[] {
  const totals = new Map<number, AdminTopProduct>();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      const current = totals.get(item.productId);
      if (current) {
        current.quantity += item.quantity;
        current.revenueSatang += item.lineTotalSatang;
      } else {
        totals.set(item.productId, {
          productId: item.productId,
          name: item.name,
          quantity: item.quantity,
          revenueSatang: item.lineTotalSatang,
        });
      }
    }
  }

  return Array.from(totals.values())
    .sort(
      (a, b) =>
        b.quantity - a.quantity ||
        b.revenueSatang - a.revenueSatang ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

export function getAdminDashboardMetrics(
  products: AdminProduct[],
  orders: AdminOrder[],
  customers: AdminCustomer[],
  reviews: AdminReview[],
): AdminDashboardMetrics {
  const statusCounts: Record<AdminOrderStatus, number> = {
    pending: 0,
    confirmed: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  for (const order of orders) {
    statusCounts[order.status] += 1;
  }

  const revenueOrders = orders.filter(
    (order) => order.status !== "cancelled",
  );
  const revenueSatang = revenueOrders.reduce(
    (total, order) => total + order.totalSatang,
    0,
  );
  const averageRating =
    reviews.length === 0
      ? 0
      : Math.round(
          (reviews.reduce((total, review) => total + review.rating, 0) /
            reviews.length) *
            10,
        ) / 10;

  return {
    revenueSatang,
    averageOrderSatang:
      revenueOrders.length === 0
        ? 0
        : Math.round(revenueSatang / revenueOrders.length),
    orderCount: orders.length,
    activeOrderCount: orders.length - statusCounts.cancelled,
    pendingOrderCount: statusCounts.pending,
    deliveredOrderCount: statusCounts.delivered,
    cancelledOrderCount: statusCounts.cancelled,
    customerCount: customers.length,
    activeCustomerCount: customers.filter(
      (customer) => customer.status === "active",
    ).length,
    productCount: products.length,
    activeProductCount: products.filter(
      (product) => product.status === "active",
    ).length,
    draftProductCount: products.filter(
      (product) => product.status === "draft",
    ).length,
    retiredProductCount: products.filter(
      (product) => product.status === "retired",
    ).length,
    reviewCount: reviews.length,
    hiddenReviewCount: reviews.filter((review) => review.isHidden).length,
    averageRating,
    statusCounts,
    topProducts: getTopAdminProducts(orders),
  };
}
