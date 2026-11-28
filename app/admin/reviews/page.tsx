import type { Metadata } from "next";
import AdminReviews from "@/components/admin/AdminReviews";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: "Reviews",
};

export default async function AdminReviewsPage() {
  await requireAdminPage("/admin/reviews");

  return <AdminReviews />;
}
