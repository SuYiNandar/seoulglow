import type { AdminProductStatus } from "@/data/admin-demo";
import type { AdminProductSort } from "@/lib/admin-demo";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminInputClass,
} from "@/components/admin/AdminUi";

type ProductFiltersProps = {
  search: string;
  status: AdminProductStatus | "all";
  category: string;
  sort: AdminProductSort;
  categories: string[];
  resultCount: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: AdminProductStatus | "all") => void;
  onCategoryChange: (value: string) => void;
  onSortChange: (value: AdminProductSort) => void;
  onClear: () => void;
};

export function renderProductFilters({
  search,
  status,
  category,
  sort,
  categories,
  resultCount,
  totalCount,
  onSearchChange,
  onStatusChange,
  onCategoryChange,
  onSortChange,
  onClear,
}: ProductFiltersProps) {
  return (
    <section className={`${adminCardClass} p-4 sm:p-5`}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <input
            id="product-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, brand, category, or ID"
            className={adminInputClass}
          />
        </div>
        <div>
          <label htmlFor="product-status-filter" className="sr-only">
            Filter by product status
          </label>
          <select
            id="product-status-filter"
            value={status}
            onChange={(event) =>
              onStatusChange(event.target.value as AdminProductStatus | "all")
            }
            className={adminInputClass}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="retired">Retired</option>
          </select>
        </div>
        <div>
          <label htmlFor="product-category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="product-category-filter"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className={adminInputClass}
          >
            <option value="all">All categories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="product-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="product-sort"
            value={sort}
            onChange={(event) =>
              onSortChange(event.target.value as AdminProductSort)
            }
            className={adminInputClass}
          >
            <option value="updated-desc">Recently updated</option>
            <option value="name-asc">Name A–Z</option>
            <option value="price-asc">Price low to high</option>
            <option value="price-desc">Price high to low</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#7B6C67]">
        <p role="status" aria-live="polite">
          Showing {resultCount} of {totalCount} products
        </p>
        <button
          type="button"
          onClick={onClear}
          className={adminGhostButtonClass}
        >
          Clear filters
        </button>
      </div>
    </section>
  );
}
