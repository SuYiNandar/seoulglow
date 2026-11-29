"use client";

import { useState } from "react";
import { useCustomers } from "@/lib/admin-customers/use-customers";
import { filterRegisteredCustomers, type CustomerSort } from "@/lib/admin-customers/types";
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
  const { customers, loading, error, reload } = useCustomers();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<CustomerSort>("joined-desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const filtered = filterRegisteredCustomers(customers, search, sort);
  const selected = !loading && !error ? customers.find(customer => customer.id === selectedId) : null;

  function clearFilters() {
    setSearch("");
    setSort("joined-desc");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader eyebrow="Audience" title="Customers"
        description="Registered customers and clearly labelled demo profiles. Demo profiles are display-only samples, not sign-in accounts. All entries are read-only." />
      <section aria-label="Customer metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="Profiles" value={loading || error ? "—" : String(customers.filter(customer => customer.source === "database").length)} detail="Registered customer profiles" />
        <AdminStatCard label="Demo profiles" value={loading || error ? "—" : String(customers.filter(customer => customer.source === "demo").length)} detail="Labelled samples; no login accounts" tone="sage" />
        <AdminStatCard label="Orders" value="—" detail="Customer checkout remains browser-local" tone="sand" />
        <AdminStatCard label="Lifetime value" value="—" detail="No account-linked order totals available" tone="plum" />
      </section>
      {renderCustomerFilters({ search, sort, resultCount: filtered.length, totalCount: customers.length,
        onSearchChange: setSearch, onSortChange: setSort, onClear: clearFilters })}
      {loading || error ? (
        <AdminEmptyState title={loading ? "Loading customers" : "Customers could not be loaded"}
          description={error ?? "Reading registered customer profiles…"}
          action={error ? <button type="button" onClick={reload} className={adminSecondaryButtonClass}>Try again</button> : undefined} />
      ) : filtered.length === 0 ? (
        <AdminEmptyState title="No matching customers" description="Try a different name, email, or customer ID."
          action={<button type="button" onClick={clearFilters} className={adminSecondaryButtonClass}>Reset filters</button>} />
      ) : renderCustomerCatalog({ customers: filtered, onView: setSelectedId })}
      {selected ? <CustomerDialog key={selected.id} customer={selected} onClose={() => setSelectedId(null)} /> : null}
    </div>
  );
}
