import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { AdminDemoProvider } from "@/context/AdminDemoContext";
import { requireAdminPage } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s | SeoulGlow Admin",
  },
  description:
    "The protected SeoulGlow admin workspace. Administrator access is verified on the server; dashboard data remains simulated.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminPage("/admin");

  return (
    <AdminDemoProvider>
      <AdminShell>{children}</AdminShell>
    </AdminDemoProvider>
  );
}
