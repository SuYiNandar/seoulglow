"use client";

import { useState } from "react";
import { useAdminDemo } from "@/context/AdminDemoContext";
import type { AdminCustomerStatus } from "@/data/admin-demo";
import {
  filterAdminCustomers,
  formatSatang,
  getAdminCustomerSummaries,
  type AdminCustomerSort,
} from "@/lib/admin-demo";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminStatCard,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import CustomerDialog from "@/components/admin/customers/CustomerDialog";
import { renderCustomerCatalog } from "@/components/admin/customers/CustomerCatalog";
import { renderCustomerFilters } from "@/components/admin/customers/CustomerFilters";

export default function AdminCustomers() {
  const { customers, orders } = useAdminDemo();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminCustomerStatus | "all">("all");
  const [sort, setSort] = useState<AdminCustomerSort>("joined-desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const summaries = getAdminCustomerSummaries(customers, orders);
  const filtered = filterAdminCustomers(summaries, {
    search,
    status,
    sort,
  });
  const selected = summaries.find((customer) => customer.id === selectedId);
  const activeCount = summaries.filter(
    (customer) => customer.status === "active",
  ).length;
  const inactiveCount = summaries.length - activeCount;
  const lifetimeValue = summaries.reduce(
    (total, customer) => total + customer.spentSatang,
    0,
  );

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setSort("joined-desc");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Audience"
        title="Customers"
        description="A privacy-conscious directory of fictional demo profiles, their storefront activity, and aggregate order value."
      />

      <section
        aria-label="Customer metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <AdminStatCard
          label="Profiles"
          value={String(summaries.length)}
          detail="Fictional demo customers"
        />
        <AdminStatCard
          label="Active"
          value={String(activeCount)}
          detail="Available in this demo directory"
          tone="sage"
        />
        <AdminStatCard
          label="Inactive"
          value={String(inactiveCount)}
          detail="Marked inactive in the demo"
          tone="sand"
        />
        <AdminStatCard
          label="Lifetime value"
          value={formatSatang(lifetimeValue)}
          detail="Excludes cancelled demo orders"
          tone="plum"
        />
      </section>

      {renderCustomerFilters({
        search,
        status,
        sort,
        resultCount: filtered.length,
        totalCount: summaries.length,
        onSearchChange: setSearch,
        onStatusChange: setStatus,
        onSortChange: setSort,
        onClear: clearFilters,
      })}

      {filtered.length === 0 ? (
        <AdminEmptyState
          title="No matching customers"
          description="Try a different name, email, or status."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className={adminSecondaryButtonClass}
            >
              Reset filters
            </button>
          }
        />
      ) : (
        renderCustomerCatalog({
          customers: filtered,
          onView: setSelectedId,
        })
      )}

      {selected ? (
        <CustomerDialog
          key={selected.id}
          customer={selected}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </div>
  );
}
