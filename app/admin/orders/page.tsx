import type { Metadata } from "next";
import AdminOrders from "@/components/admin/AdminOrders";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Orders",
};

export default async function AdminOrdersPage() {
  await requireAdminPage("/admin/orders");

  return <AdminOrders />;
}
