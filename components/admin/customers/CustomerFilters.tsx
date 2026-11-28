import type { AdminCustomerStatus } from "@/data/admin-demo";
import type { AdminCustomerSort } from "@/lib/admin-demo";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminInputClass,
} from "@/components/admin/AdminUi";

type CustomerFiltersProps = {
  search: string;
  status: AdminCustomerStatus | "all";
  sort: AdminCustomerSort;
  resultCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: AdminCustomerStatus | "all") => void;
  onSortChange: (value: AdminCustomerSort) => void;
  onClear: () => void;
};

export function renderCustomerFilters({
  search,
  status,
  sort,
  resultCount,
  totalCount,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onClear,
}: CustomerFiltersProps) {
  return (
    <section className={`${adminCardClass} p-4 sm:p-5`}>
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <label htmlFor="customer-search" className="sr-only">
            Search customers
          </label>
          <input
            id="customer-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, email, or customer ID"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="customer-status-filter" className="sr-only">
            Filter by customer status
          </label>
          <select
            id="customer-status-filter"
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value as AdminCustomerStatus | "all")
            }
            className={adminInputClass}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label htmlFor="customer-sort" className="sr-only">
            Sort customers
          </label>
          <select
            id="customer-sort"
            value={sort}
            onChange={(event) =>
              onSortChange(event.target.value as AdminCustomerSort)
            }
            className={adminInputClass}
          >
            <option value="joined-desc">Newest joined</option>
            <option value="spend-desc">Highest lifetime value</option>
            <option value="name-asc">Name A–Z</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#7B6C67]">
        <p role="status" aria-live="polite">
          Showing {resultCount} of {totalCount} customers
        </p>
        <button type="button" onClick={onClear} className={adminGhostButtonClass}>
          Clear filters
        </button>
      </div>
    </section>
  );
}
