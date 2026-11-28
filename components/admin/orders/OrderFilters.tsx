import type { AdminOrderSource, AdminOrderStatus } from "@/data/admin-demo";
import type { AdminOrderSort } from "@/lib/admin-demo";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminInputClass,
} from "@/components/admin/AdminUi";

type OrderFiltersProps = {
  search: string;
  status: AdminOrderStatus | "all";
  source: AdminOrderSource | "all";
  sort: AdminOrderSort;
  resultCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: AdminOrderStatus | "all") => void;
  onSourceChange: (value: AdminOrderSource | "all") => void;
  onSortChange: (value: AdminOrderSort) => void;
  onClear: () => void;
};

export function renderOrderFilters({
  search,
  status,
  source,
  sort,
  resultCount,
  totalCount,
  onSearchChange,
  onStatusChange,
  onSourceChange,
  onSortChange,
  onClear,
}: OrderFiltersProps) {
  return (
    <section className={`${adminCardClass} p-4 sm:p-5`}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <input
            id="order-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search order, customer, or customer ID"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="order-status-filter" className="sr-only">
            Filter by order status
          </label>
          <select
            id="order-status-filter"
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value as AdminOrderStatus | "all")
            }
            className={adminInputClass}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div>
          <label htmlFor="order-source-filter" className="sr-only">
            Filter by order source
          </label>
          <select
            id="order-source-filter"
            value={source}
            onChange={(event) =>
              onSourceChange(event.target.value as AdminOrderSource | "all")
            }
            className={adminInputClass}
          >
            <option value="all">All sources</option>
            <option value="web_demo">Web demo</option>
            <option value="legacy_import">Legacy import</option>
          </select>
        </div>
        <div>
          <label htmlFor="order-sort" className="sr-only">
            Sort orders
          </label>
          <select
            id="order-sort"
            value={sort}
            onChange={(event) =>
              onSortChange(event.target.value as AdminOrderSort)
            }
            className={adminInputClass}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="total-desc">Highest total</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#7B6C67]">
        <p role="status" aria-live="polite">
          Showing {resultCount} of {totalCount} orders
        </p>
        <button type="button" onClick={onClear} className={adminGhostButtonClass}>
          Clear filters
        </button>
      </div>
    </section>
  );
}
