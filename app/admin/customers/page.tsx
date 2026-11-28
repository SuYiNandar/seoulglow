import type { Metadata } from "next";
import AdminCustomers from "@/components/admin/AdminCustomers";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Customers",
};

export default async function AdminCustomersPage() {
  await requireAdminPage("/admin/customers");

  return <AdminCustomers />;
}
