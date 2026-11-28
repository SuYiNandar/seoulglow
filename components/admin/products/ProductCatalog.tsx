import Image from "next/image";
import type { AdminProduct } from "@/data/admin-demo";
import { formatAdminDate, formatSatang } from "@/lib/admin-demo";
import AdminStatusBadge from "@/components/admin/AdminStatusBadge";
import {
  adminCardClass,
  adminGhostButtonClass,
} from "@/components/admin/AdminUi";

type ProductCatalogProps = {
  products: AdminProduct[];
  onEdit: (product: AdminProduct) => void;
  onRetire: (product: AdminProduct) => void;
};

export function renderProductCatalog({
  products,
  onEdit,
  onRetire,
}: ProductCatalogProps) {
  return (
    <>
      <section className={`${adminCardClass} hidden overflow-hidden md:block`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <caption className="sr-only">Product catalog</caption>
            <thead className="bg-[#FCF8F5] text-[10px] uppercase tracking-[0.14em] text-[#786761]">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Price
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Updated
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E6E1]">
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="align-middle hover:bg-[#FDF9F7]"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EDE2DD] bg-[#F8F1EE]">
                        <Image
                          unoptimized
                          src={product.image}
                          alt={`Product image for ${product.name}`}
                          width={48}
                          height={48}
                          className="h-full w-full object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-xs break-words font-semibold text-[#3D3035]">
                          {product.name}
                        </p>
                        <p className="mt-1 text-xs text-[#786761]">
                          #{product.id} · {product.brand}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[#5C4A50]">
                    {product.category}
                  </td>
                  <td className="px-4 py-4 font-semibold tabular-nums text-[#4C3A42]">
                    {formatSatang(product.priceSatang)}
                  </td>
                  <td className="px-4 py-4">
                    <AdminStatusBadge status={product.status} />
                  </td>
                  <td className="px-4 py-4 text-[#7B6C67]">
                    {formatAdminDate(product.updatedAt)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={product.status === "retired"}
                        title={
                          product.status === "retired"
                            ? "Retired products preserve their identity and cannot be edited"
                            : undefined
                        }
                        onClick={() => onEdit(product)}
                        className={adminGhostButtonClass}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={product.status === "retired"}
                        onClick={() => onRetire(product)}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl px-3 py-2 text-sm font-semibold text-[#9E3E38] transition-colors hover:bg-[#FCEAE8] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Retire
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="space-y-3 md:hidden">
        {products.map((product) => (
          <article key={product.id} className={`${adminCardClass} p-4`}>
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EDE2DD] bg-[#F8F1EE]">
                <Image
                  unoptimized
                  src={product.image}
                  alt={`Product image for ${product.name}`}
                  width={56}
                  height={56}
                  className="h-full w-full object-contain p-1"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-[#3D3035]">
                  {product.name}
                </p>
                <p className="mt-1 text-xs text-[#786761]">
                  #{product.id} · {product.brand}
                </p>
                <div className="mt-2">
                  <AdminStatusBadge status={product.status} />
                </div>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FBF5F1] px-3 py-3 text-xs">
              <div>
                <dt className="text-[#786761]">Price</dt>
                <dd className="mt-1 font-semibold text-[#4C3A42]">
                  {formatSatang(product.priceSatang)}
                </dd>
              </div>
              <div>
                <dt className="text-[#786761]">Category</dt>
                <dd className="mt-1 font-medium text-[#5C4A50]">
                  {product.category}
                </dd>
              </div>
            </dl>
            <div className="mt-3 flex items-center justify-end gap-1">
              <button
                type="button"
                disabled={product.status === "retired"}
                onClick={() => onEdit(product)}
                className={adminGhostButtonClass}
              >
                Edit
              </button>
              <button
                type="button"
                disabled={product.status === "retired"}
                onClick={() => onRetire(product)}
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-[#9E3E38] hover:bg-[#FCEAE8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Retire
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
