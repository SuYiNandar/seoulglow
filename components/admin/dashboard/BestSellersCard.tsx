import Link from "next/link";
import type { AdminTopProduct } from "@/lib/admin-demo";
import { formatSatang } from "@/lib/admin-demo";
import {
  adminCardClass,
  adminGhostButtonClass,
} from "@/components/admin/AdminUi";

export default function BestSellersCard({
  products,
}: {
  products: AdminTopProduct[];
}) {
  return (
    <section className={`${adminCardClass} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#332A2E]">
            Best sellers
          </h2>
          <p className="mt-1 text-sm text-[#7B6C67]">
            Units sold in non-cancelled demo orders.
          </p>
        </div>
        <Link href="/admin/products" className={adminGhostButtonClass}>
          Catalog
        </Link>
      </div>

      <div className="mt-4 divide-y divide-[#F0E6E1]">
        {products.slice(0, 4).map((product, index) => (
          <div
            key={product.productId}
            className="flex items-center gap-3 py-3.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4E8E5] text-xs font-semibold text-[#8E5268]">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[#43353A]">
                {product.name}
              </p>
              <p className="mt-1 text-xs text-[#8A7872]">
                Product #{product.productId} · {product.quantity} units
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-[#5D3847]">
              {formatSatang(product.revenueSatang)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
