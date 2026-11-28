"use client";

import Link from "next/link";
import {
  AdminPageHeader,
  AdminStatCard,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import { useAdminDemo } from "@/context/AdminDemoContext";
import {
  filterAdminOrders,
  formatAdminNumber,
  formatSatang,
  getAdminDashboardMetrics,
} from "@/lib/admin-demo";
import BestSellersCard from "@/components/admin/dashboard/BestSellersCard";
import OrderPipelineCard from "@/components/admin/dashboard/OrderPipelineCard";
import RecentOrdersCard from "@/components/admin/dashboard/RecentOrdersCard";
import ReviewWatchCard from "@/components/admin/dashboard/ReviewWatchCard";

export default function AdminDashboard() {
  const { products, orders, customers, reviews } = useAdminDemo();
  const metrics = getAdminDashboardMetrics(
    products,
    orders,
    customers,
    reviews,
  );
  const recentOrders = filterAdminOrders(orders, { sort: "newest" }).slice(0, 4);
  const attentionReviews = [...reviews]
    .filter((review) => review.isHidden || review.rating <= 2)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Store overview"
        title="A quiet view of the shop."
        description="A simulated snapshot of catalog health, order movement, and customer activity. Every number is generated from isolated demo records."
        actions={
          <>
            <Link href="/admin/orders" className={adminSecondaryButtonClass}>
              Review orders
            </Link>
            <Link href="/admin/products" className={adminPrimaryButtonClass}>
              Manage catalog
            </Link>
          </>
        }
      />

      <section
        aria-label="Store metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Net merchandise"
          value={formatSatang(metrics.revenueSatang)}
          detail={`${metrics.activeOrderCount} non-cancelled demo orders`}
        />
        <AdminStatCard
          label="Orders"
          value={formatAdminNumber(metrics.orderCount)}
          detail={`${metrics.pendingOrderCount} pending · ${metrics.deliveredOrderCount} delivered`}
          tone="plum"
        />
        <AdminStatCard
          label="Customers"
          value={formatAdminNumber(metrics.customerCount)}
          detail={`${metrics.activeCustomerCount} active demo profiles`}
          tone="sage"
        />
        <AdminStatCard
          label="Average order"
          value={formatSatang(metrics.averageOrderSatang)}
          detail="Cancelled orders are excluded"
          tone="sand"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <RecentOrdersCard orders={recentOrders} />
        <OrderPipelineCard metrics={metrics} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <BestSellersCard products={metrics.topProducts} />
        <ReviewWatchCard reviews={attentionReviews} />
      </div>
    </div>
  );
}
