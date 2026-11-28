import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Overview",
};

export default async function AdminOverviewPage() {
  await requireAdminPage("/admin");

  return <AdminDashboard />;
}
