"use client";

import { useEffect, useRef, useState } from "react";
import {
  useAdminDemo,
  type AdminActionResult,
} from "@/context/AdminDemoContext";
import type { AdminProduct, AdminProductStatus } from "@/data/admin-demo";
import {
  filterAdminProducts,
  type AdminProductSort,
} from "@/lib/admin-demo";
import AdminDialog from "@/components/admin/AdminDialog";
import {
  AdminEmptyState,
  AdminFeedback,
  AdminPageHeader,
  adminDangerButtonClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import ProductForm from "@/components/admin/products/ProductForm";
import { renderProductCatalog } from "@/components/admin/products/ProductCatalog";
import { renderProductCounts } from "@/components/admin/products/ProductCounts";
import { renderProductFilters } from "@/components/admin/products/ProductFilters";
import {
  loadManagedProducts,
  retireManagedProduct,
} from "@/lib/product-images/admin-client";
import type { ManagedProduct } from "@/lib/product-images";

export default function AdminProducts() {
  const { products: demoProducts, retireProduct } = useAdminDemo();
  const [managedProducts, setManagedProducts] = useState<ManagedProduct[]>([]);
  const [persistence, setPersistence] = useState<
    "loading" | "ready" | "unavailable" | "error"
  >("loading");
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const products =
    persistence === "ready"
      ? managedProducts
      : persistence === "unavailable"
        ? demoProducts
        : [];
  const loadInFlight = useRef<Promise<void> | null>(null);

  function reloadProducts(): Promise<void> {
    if (loadInFlight.current) return loadInFlight.current;
    setPersistence("loading");
    setLoadError("");
    const request = (async () => {
      try {
        const result = await loadManagedProducts();
        if (result.ok) {
          setManagedProducts(result.products);
          setPersistence("ready");
        } else {
          setPersistence(result.configured ? "error" : "unavailable");
          setLoadError(result.error);
        }
      } catch {
        setPersistence("error");
        setLoadError(
          "Could not load saved products. Check your connection and retry.",
        );
      }
    })();
    loadInFlight.current = request;
    void request.finally(() => {
      loadInFlight.current = null;
    });
    return request;
  }

  useEffect(() => {
    void reloadProducts();
  }, []);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminProductStatus | "all">("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<AdminProductSort>("updated-desc");
  const [editor, setEditor] = useState<AdminProduct | "new" | null>(null);
  const [retiring, setRetiring] = useState<AdminProduct | null>(null);
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);

  const filtered = filterAdminProducts(products, {
    search,
    status,
    category,
    sort,
  });
  const categories = Array.from(
    new Set(products.map((product) => product.category)),
  ).sort((a, b) => a.localeCompare(b));
  const activeCount = products.filter(
    (product) => product.status === "active",
  ).length;
  const draftCount = products.filter(
    (product) => product.status === "draft",
  ).length;
  const retiredCount = products.filter(
    (product) => product.status === "retired",
  ).length;

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setCategory("all");
    setSort("updated-desc");
  }

  function handleSaved(message: string, saved?: ManagedProduct) {
    if (saved) {
      setManagedProducts((current) => [
        ...current.filter((product) => product.id !== saved.id),
        saved,
      ]);
    }
    setEditor(null);
    setFeedback({ ok: true, message });
  }

  async function handleRetire() {
    if (
      !retiring ||
      busy ||
      persistence === "loading" ||
      persistence === "error"
    ) {
      return;
    }
    setBusy(true);
    try {
      if (persistence === "ready") {
        const managed = managedProducts.find(
          (product) => product.id === retiring.id,
        );
        if (!managed) {
          setFeedback({
            ok: false,
            message:
              "This product changed. Reload products before retiring it.",
          });
          await reloadProducts();
          return;
        }
        const result = await retireManagedProduct(managed);
        setFeedback(result);
        if (result.ok) {
          setManagedProducts((current) =>
            current.map((product) =>
              product.id === result.product.id ? result.product : product,
            ),
          );
          setRetiring(null);
        }
      } else {
        const result = retireProduct(retiring.id);
        setFeedback(result);
        if (result.ok) setRetiring(null);
      }
    } catch {
      setFeedback({
        ok: false,
        message: "Retirement was not confirmed. Reload products to check.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Products"
        description="Manage products and their images. Existing product identities and local image files are preserved."
        actions={
          <button
            type="button"
            disabled={persistence === "loading" || persistence === "error"}
            onClick={() => {
              setFeedback(null);
              setEditor("new");
            }}
            className={adminPrimaryButtonClass}
          >
            Add product
          </button>
        }
      />

      <AdminFeedback result={feedback} />
      <div
        role="status"
        className="rounded-xl border border-[#E8D5DC] bg-[#FFF9F7] p-4 text-sm text-[#704A58]"
      >
        {persistence === "ready"
          ? "Products and images save to Supabase. Other admin sections remain separate demo data."
          : persistence === "loading"
            ? "Checking Supabase product storage…"
            : persistence === "unavailable"
              ? `${loadError} The displayed sample catalog is a separate demo and does not update the public shop.`
              : loadError}
        {(persistence === "error" || persistence === "unavailable") && (
          <button
            type="button"
            className="ml-3 min-h-11 underline"
            onClick={() => void reloadProducts()}
          >
            Retry connection
          </button>
        )}
      </div>

      {renderProductCounts({
        total: products.length,
        active: activeCount,
        draft: draftCount,
        retired: retiredCount,
      })}

      {renderProductFilters({
        search,
        status,
        category,
        sort,
        categories,
        resultCount: filtered.length,
        totalCount: products.length,
        onSearchChange: setSearch,
        onStatusChange: setStatus,
        onCategoryChange: setCategory,
        onSortChange: setSort,
        onClear: clearFilters,
      })}

      {persistence === "loading" ? (
        <AdminEmptyState
          title="Loading products"
          description="Checking Supabase product storage before showing the catalog."
        />
      ) : persistence === "error" ? (
        <AdminEmptyState
          title="Products could not be loaded"
          description={
            loadError || "Check your connection and try again before editing."
          }
          action={
            <button
              type="button"
              onClick={() => void reloadProducts()}
              className={adminSecondaryButtonClass}
            >
              Retry connection
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <AdminEmptyState
          title="No matching products"
          description="Try a broader search, another status, or a different category."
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
        renderProductCatalog({
          products: filtered,
          onEdit: (product) => {
            setFeedback(null);
            setEditor(product);
          },
          onRetire: setRetiring,
        })
      )}

      <datalist id="admin-product-categories">
        {categories.map((item) => (
          <option key={item} value={item} />
        ))}
      </datalist>

      <AdminDialog
        preventClose={busy}
        open={editor !== null}
        onClose={() => {
          if (!busy) setEditor(null);
        }}
        title={editor === "new" ? "Add product" : "Edit product"}
        description={
          persistence === "ready"
            ? "Save product fields and up to five images together."
            : "Image persistence is unavailable; demo fields reset on reload."
        }
      >
        {editor ? (
          <ProductForm
            key={editor === "new" ? "new" : editor.id}
            product={editor}
            managed={
              editor !== "new"
                ? managedProducts.find((product) => product.id === editor.id)
                : undefined
            }
            persistence={persistence}
            onBusy={setBusy}
            onReload={reloadProducts}
            onSaved={handleSaved}
            onCancel={() => {
              if (!busy) setEditor(null);
            }}
          />
        ) : null}
      </AdminDialog>

      <AdminDialog
        preventClose={busy}
        open={retiring !== null}
        onClose={() => {
          if (!busy) setRetiring(null);
        }}
        size="md"
        title="Retire this product?"
        description={
          persistence === "ready"
            ? "Retire the saved product without deleting its images or history."
            : "This is a soft status change in the demo catalog."
        }
      >
        <p className="text-sm leading-6 text-[#5C4A50]">
          <span className="font-semibold">{retiring?.name}</span> will remain
          visible in the admin catalog with its original ID and price. It will
          not be deleted or replaced.
        </p>
        <div className="mt-5 rounded-xl bg-[#FAF3EF] px-4 py-3 text-xs leading-5 text-[#806B63]">
          {persistence === "ready"
            ? "Retired products remain in Supabase and cannot be edited here."
            : "Retired products cannot be edited in this demo. Reloading restores the sample catalog."}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#EDE2DD] pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => setRetiring(null)}
            className={adminSecondaryButtonClass}
          >
            Keep product
          </button>
          <button
            type="button"
            disabled={
              busy || persistence === "loading" || persistence === "error"
            }
            onClick={() => void handleRetire()}
            className={adminDangerButtonClass}
          >
            Retire product
          </button>
        </div>
      </AdminDialog>
    </div>
  );
}
