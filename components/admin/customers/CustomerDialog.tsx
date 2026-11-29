"use client";

import { formatAdminDate } from "@/lib/admin-demo";
import type { RegisteredCustomer } from "@/lib/admin-customers/types";
import AdminDialog from "@/components/admin/AdminDialog";
import { initials } from "@/components/admin/customers/initials";

type CustomerDialogProps = { customer: RegisteredCustomer | null; onClose: () => void };

export default function CustomerDialog({ customer, onClose }: CustomerDialogProps) {
  if (!customer) return null;
  return (
    <AdminDialog open onClose={onClose} title={customer.name}
      description={`${customer.source === "demo" ? "Demo profile" : "Customer profile"} · Joined ${formatAdminDate(customer.joinedAt)}`}>
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-2xl bg-[#FBF4F1] px-4 py-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8CDD5] text-base font-semibold text-[#6E3D4F]">{initials(customer.name)}</span>
          <div className="min-w-0">
            <p className="break-all text-sm font-semibold text-[#43353A]">{customer.email}</p>
            <p className="mt-2 break-all text-xs text-[#5C4A50]">Profile ID: {customer.id}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {["Orders", "Lifetime value", "Last order"].map(label => (
            <div key={label} className="rounded-xl border border-[#EDE2DD] px-4 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C4A50]">{label}</p>
              <p className="mt-1.5 font-serif text-2xl font-semibold text-[#43353A]">—</p>
            </div>
          ))}
        </div>
        <p className="rounded-xl bg-[#FAF3EF] px-4 py-3 text-sm leading-6 text-[#5C4A50]">
          {customer.source === "demo" ? "Demo customer: a display-only sample. No sign-in account or database profile was created." : "Read-only registered profile."} Account status and account-linked order totals are not available here.
          Customer checkout orders remain in the customer’s browser and are not linked to this directory.
        </p>
      </div>
    </AdminDialog>
  );
}
