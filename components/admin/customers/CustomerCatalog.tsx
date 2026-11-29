import { formatAdminDate } from "@/lib/admin-demo";
import type { RegisteredCustomer } from "@/lib/admin-customers/types";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import { initials } from "@/components/admin/customers/initials";

type CustomerCatalogProps = {
  customers: RegisteredCustomer[];
  onView: (id: string) => void;
};

export function renderCustomerCatalog({
  customers,
  onView,
}: CustomerCatalogProps) {
  return (
    <>
      <section className={`${adminCardClass} hidden overflow-hidden md:block`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <caption className="sr-only">
              Registered customers and labelled demo profiles
            </caption>
            <thead className="bg-[#FCF8F5] text-[10px] uppercase tracking-[0.14em] text-[#8A7872]">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Joined
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Orders
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Lifetime value
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E6E1]">
              {customers.map((customer) => (
                <tr key={customer.id} className="hover:bg-[#FDF9F7]">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EBD5DC] text-xs font-semibold text-[#6E3D4F]">
                        {initials(customer.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#43353A]">
                          {customer.name}
                          {customer.source === "demo" && <span className="ml-2 text-xs font-normal text-[#704A58]">Demo customer</span>}
                        </p>
                        <p className="mt-1 break-all text-xs text-[#8A7872]">
                          {customer.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[#7B6C67]">
                    {formatAdminDate(customer.joinedAt)}
                  </td>
                  <td className="px-4 py-4 tabular-nums text-[#5C4A50]">
                    —
                  </td>
                  <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#43353A]">
                    —
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-xs text-[#5C4A50]">Not available</span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onView(customer.id)}
                      className={adminGhostButtonClass}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {customers.map((customer) => (
          <article key={customer.id} className={`${adminCardClass} p-4`}>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EBD5DC] text-sm font-semibold text-[#6E3D4F]">
                {initials(customer.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#43353A]">
                  {customer.name}
                          {customer.source === "demo" && <span className="ml-2 text-xs font-normal text-[#704A58]">Demo customer</span>}
                </p>
                <p className="mt-1 break-all text-xs text-[#8A7872]">
                  {customer.email}
                </p>
                <div className="mt-2">
                  <span className="text-xs text-[#5C4A50]">Not available</span>
                </div>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FBF5F1] px-3 py-3 text-xs">
              <div>
                <dt className="text-[#8A7872]">Orders</dt>
                <dd className="mt-1 font-semibold text-[#43353A]">
                  —
                </dd>
              </div>
              <div>
                <dt className="text-[#8A7872]">Lifetime value</dt>
                <dd className="mt-1 font-semibold text-[#5D3847]">
                  —
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onView(customer.id)}
              className={`${adminSecondaryButtonClass} mt-3 w-full`}
            >
              View customer
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
