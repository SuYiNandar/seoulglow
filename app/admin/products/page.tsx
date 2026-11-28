import type { Metadata } from "next";
import AdminProducts from "@/components/admin/AdminProducts";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Products",
};

export default async function AdminProductsPage() {
  await requireAdminPage("/admin/products");

  return <AdminProducts />;
}
