import Link from "next/link";
import type { AdminOrder } from "@/data/admin-demo";
import { formatAdminDate, formatSatang } from "@/lib/admin-demo";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  adminCardClass,
  adminGhostButtonClass,
} from "@/components/admin/AdminUi";

export default function RecentOrdersCard({ orders }: { orders: AdminOrder[] }) {
  return (
    <section className={`${adminCardClass} min-w-0 overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE2DD] px-5 py-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#332A2E]">
            Recent orders
          </h2>
          <p className="mt-1 text-sm text-[#7B6C67]">
            Latest demo activity across the storefront.
          </p>
        </div>
        <Link href="/admin/orders" className={adminGhostButtonClass}>
          View all
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <caption className="sr-only">
            Four most recent simulated orders
          </caption>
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
                Date
              </th>
              <th scope="col" className="px-5 py-3 text-right font-semibold">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0E6E1]">
            {orders.map((order) => (
              <tr key={order.orderNumber} className="hover:bg-[#FDF9F7]">
                <td className="px-5 py-4">
                  <Link
                    href="/admin/orders"
                    className="font-semibold text-[#5D3847] hover:text-[#8E3F5A]"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="mt-1 text-xs text-[#8A7872]">
                    {order.totalItems}{" "}
                    {order.totalItems === 1 ? "item" : "items"}
                  </p>
                </td>
                <td className="px-4 py-4 text-[#5C4A50]">
                  {order.customerName}
                </td>
                <td className="px-4 py-4">
                  <AdminStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-4 text-[#7B6C67]">
                  {formatAdminDate(order.createdAt)}
                </td>
                <td className="px-5 py-4 text-right font-semibold tabular-nums text-[#332A2E]">
                  {formatSatang(order.totalSatang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
