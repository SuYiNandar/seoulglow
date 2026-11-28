"use client";

import { useRef, useState, type FormEvent } from "react";
import { useAdminDemo, type AdminActionResult } from "@/context/AdminDemoContext";
import type { AdminProduct } from "@/data/admin-demo";
import {
  adminProductToForm,
  type AdminProductFieldErrors,
  type AdminProductFormInput,
  type AdminProductFormStatus,
} from "@/lib/admin-demo";
import { saveManagedProduct } from "@/lib/product-images/admin-client";
import type {
  ManagedProduct,
  SelectedProductImage,
} from "@/lib/product-images";
import {
  AdminFeedback,
  AdminField,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";
import ProductImagePicker from "@/components/admin/ProductImagePicker";

const blankProduct: AdminProductFormInput = {
  name: "",
  cardName: "",
  brand: "",
  category: "",
  description: "",
  price: "",
  status: "active",
};

type ProductFormProps = {
  product: AdminProduct | "new";
  onSaved: (message: string, product?: ManagedProduct) => void;
  managed?: ManagedProduct;
  persistence: "loading" | "ready" | "unavailable" | "error";
  onBusy: (busy: boolean) => void;
  onReload: () => Promise<void>;
  onCancel: () => void;
};

export default function ProductForm({
  product,
  managed,
  persistence,
  onBusy,
  onReload,
  onSaved,
  onCancel,
}: ProductFormProps) {
  const { addProduct, editProduct } = useAdminDemo();
  const [values, setValues] = useState<AdminProductFormInput>(() =>
    product === "new" ? blankProduct : adminProductToForm(product),
  );
  const [errors, setErrors] = useState<AdminProductFieldErrors>({});
  const [feedback, setFeedback] = useState<AdminActionResult | null>(null);
  const [images, setImages] = useState<SelectedProductImage[]>(() =>
    (managed?.images ?? []).map((image) => ({
      key: image.id,
      url: image.url,
      saved: image,
    })),
  );
  const [saving, setSaving] = useState(false);
  const [conflicted, setConflicted] = useState(false);
  const savingRef = useRef(false);
  const createKey = useRef("");

  function updateField<K extends keyof AdminProductFormInput>(
    field: K,
    value: AdminProductFormInput[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      conflicted ||
      savingRef.current ||
      persistence === "loading" ||
      persistence === "error"
    ) {
      return;
    }
    if (persistence === "unavailable" && images.length) {
      setFeedback({
        ok: false,
        message:
          "Image persistence is unavailable. Remove the previews to save demo fields only, or configure Supabase.",
      });
      return;
    }

    savingRef.current = true;
    setSaving(true);
    onBusy(true);

    try {
      if (persistence === "ready") {
        createKey.current ||= crypto.randomUUID();
        const result = await saveManagedProduct(
          managed ?? "new",
          values,
          images,
          createKey.current,
        );
        if (!result.ok) {
          setErrors(result.errors ?? {});
          setFeedback(result);
          if (result.conflict) {
            setConflicted(true);
            await onReload();
          }
          return;
        }
        onSaved(result.message, result.product);
      } else {
        const result =
          product === "new" ? addProduct(values) : editProduct(product.id, values);
        if (!result.ok) {
          setErrors(result.errors ?? {});
          setFeedback(result);
          return;
        }
        onSaved(result.message);
      }
    } catch {
      setFeedback({
        ok: false,
        message:
          "Save was not confirmed. Your selection is still here. Reload products to check before retrying.",
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
      onBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset disabled={saving} className="space-y-4">
        <AdminFeedback result={feedback} />

        <AdminField
          label="Product name"
          htmlFor="product-name"
          error={errors.name}
          hint="Use the full identity shown to customers."
        >
          <input
            id="product-name"
            type="text"
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={
              errors.name ? "product-name-error" : "product-name-hint"
            }
            autoFocus
            className={adminInputClass}
          />
        </AdminField>

        <div className="grid gap-4 sm:grid-cols-2">
          <AdminField
            label="Card heading"
            htmlFor="product-card-name"
            error={errors.cardName}
            hint="Optional shorter label for product cards."
          >
            <input
              id="product-card-name"
              type="text"
              value={values.cardName}
              onChange={(event) => updateField("cardName", event.target.value)}
              aria-invalid={Boolean(errors.cardName)}
              aria-describedby={
                errors.cardName
                  ? "product-card-name-error"
                  : "product-card-name-hint"
              }
              className={adminInputClass}
            />
          </AdminField>

          <AdminField
            label="Brand"
            htmlFor="product-brand"
            error={errors.brand}
          >
            <input
              id="product-brand"
              type="text"
              value={values.brand}
              onChange={(event) => updateField("brand", event.target.value)}
              aria-invalid={Boolean(errors.brand)}
              aria-describedby={
                errors.brand ? "product-brand-error" : undefined
              }
              className={adminInputClass}
            />
          </AdminField>

          <AdminField
            label="Category"
            htmlFor="product-category"
            error={errors.category}
            hint="Free text; existing categories are suggested."
          >
            <input
              id="product-category"
              type="text"
              list="admin-product-categories"
              value={values.category}
              onChange={(event) => updateField("category", event.target.value)}
              aria-invalid={Boolean(errors.category)}
              aria-describedby={
                errors.category
                  ? "product-category-error"
                  : "product-category-hint"
              }
              className={adminInputClass}
            />
          </AdminField>

          <AdminField
            label="Price (THB)"
            htmlFor="product-price"
            error={errors.price}
            hint="Up to 2 decimals. This demo stores integer satang."
          >
            <input
              id="product-price"
              type="text"
              inputMode="decimal"
              value={values.price}
              onChange={(event) => updateField("price", event.target.value)}
              aria-invalid={Boolean(errors.price)}
              aria-describedby={
                errors.price ? "product-price-error" : "product-price-hint"
              }
              className={adminInputClass}
            />
          </AdminField>

          <AdminField
            label="Catalog status"
            htmlFor="product-status"
            error={errors.status}
            className="sm:col-span-2"
          >
            <select
              id="product-status"
              value={values.status}
              onChange={(event) =>
                updateField(
                  "status",
                  event.target.value as AdminProductFormStatus,
                )
              }
              aria-invalid={Boolean(errors.status)}
              aria-describedby={
                errors.status ? "product-status-error" : undefined
              }
              className={adminInputClass}
            >
              <option value="active">Active</option>
              <option value="draft">Draft</option>
            </select>
          </AdminField>
        </div>

        <AdminField
          label="Description"
          htmlFor="product-description"
          error={errors.description}
        >
          <textarea
            id="product-description"
            rows={4}
            value={values.description}
            onChange={(event) => updateField("description", event.target.value)}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "product-description-error" : undefined
            }
            className={adminInputClass}
          />
        </AdminField>

        <ProductImagePicker
          images={images}
          onChange={setImages}
          disabled={
            saving || persistence === "loading" || persistence === "error"
          }
        />
        {persistence !== "ready" && (
          <p
            role="status"
            className="rounded-xl bg-[#FAF3EF] px-4 py-3 text-xs leading-5 text-[#806B63]"
          >
            {persistence === "loading"
              ? "Checking image persistence…"
              : "Permanent image persistence is unavailable. Selected images are previews only and are not uploaded or saved."}
          </p>
        )}
        {saving && (
          <p role="status" className="text-sm text-[#A94D6B]">
            Validating and saving product images…
          </p>
        )}
      </fieldset>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#EDE2DD] pt-5 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className={adminSecondaryButtonClass}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={
            saving ||
            conflicted ||
            persistence === "loading" ||
            persistence === "error"
          }
          className={`${adminPrimaryButtonClass} disabled:opacity-50`}
        >
          {saving
            ? "Saving…"
            : persistence === "ready"
              ? "Save product and images"
              : product === "new"
                ? "Add demo product"
                : "Save demo changes"}
        </button>
      </div>
    </form>
  );
}
