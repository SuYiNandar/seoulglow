import type { AdminOrder } from "@/data/admin-demo";
import {
  adminOrderSourceLabels,
  formatAdminDate,
  formatSatang,
} from "@/lib/admin-demo";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  adminCardClass,
  adminGhostButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";

type OrderCatalogProps = {
  orders: AdminOrder[];
  onOpen: (orderNumber: string) => void;
};

export function renderOrderCatalog({ orders, onOpen }: OrderCatalogProps) {
  return (
    <>
      <section className={`${adminCardClass} hidden overflow-hidden md:block`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <caption className="sr-only">Simulated customer orders</caption>
            <thead className="bg-[#FCF8F5] text-[10px] uppercase tracking-[0.14em] text-[#8A7872]">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Order
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Items
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Total
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E6E1]">
              {orders.map((order) => (
                <tr key={order.orderNumber} className="hover:bg-[#FDF9F7]">
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onOpen(order.orderNumber)}
                      className="text-left font-semibold text-[#5D3847] hover:text-[#8E3F5A]"
                    >
                      {order.orderNumber}
                    </button>
                    <p className="mt-1 text-xs text-[#8A7872]">
                      {formatAdminDate(order.createdAt)} ·{" "}
                      {adminOrderSourceLabels[order.source]}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="font-medium text-[#5C4A50]">
                      {order.customerName}
                    </p>
                    <p className="mt-1 text-xs text-[#8A7872]">
                      {order.customerId}
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <AdminStatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-4 tabular-nums text-[#5C4A50]">
                    {order.totalItems}
                  </td>
                  <td className="px-4 py-4 text-right font-semibold tabular-nums text-[#43353A]">
                    {formatSatang(order.totalSatang)}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpen(order.orderNumber)}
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
        {orders.map((order) => (
          <article
            key={order.orderNumber}
            className={`${adminCardClass} p-4`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-[#43353A]">
                  {order.orderNumber}
                </p>
                <p className="mt-1 text-xs text-[#8A7872]">
                  {formatAdminDate(order.createdAt)}
                </p>
              </div>
              <AdminStatusBadge status={order.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FBF5F1] px-3 py-3 text-xs">
              <div>
                <dt className="text-[#8A7872]">Customer</dt>
                <dd className="mt-1 font-medium text-[#5C4A50]">
                  {order.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-[#8A7872]">Total</dt>
                <dd className="mt-1 font-semibold text-[#5D3847]">
                  {formatSatang(order.totalSatang)}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onOpen(order.orderNumber)}
              className={`${adminSecondaryButtonClass} mt-3 w-full`}
            >
              View order details
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
