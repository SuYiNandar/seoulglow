import type { AdminProduct } from "@/data/admin-demo";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/data/products";
import { formatAdminPriceInput } from "./formatters";
import type {
  AdminProductFieldErrors,
  AdminProductFilters,
  AdminProductFormInput,
  AdminProductFormStatus,
  AdminProductMutation,
  AdminProductValidation,
} from "./types";

function isAdminProductFormStatus(
  value: string,
): value is AdminProductFormStatus {
  return value === "active" || value === "draft";
}

export function validateAdminProductForm(
  input: AdminProductFormInput,
): AdminProductValidation {
  const errors: AdminProductFieldErrors = {};
  const name = input.name.trim();
  const cardName = input.cardName.trim();
  const brand = input.brand.trim();
  const category = input.category.trim();
  const description = input.description.trim();
  const price = input.price.trim();

  if (name.length < 2 || name.length > 120) {
    errors.name = "Use a product name between 2 and 120 characters.";
  }
  if (cardName.length > 80) {
    errors.cardName = "Keep the card name to 80 characters or fewer.";
  }
  if (brand.length < 2 || brand.length > 60) {
    errors.brand = "Use a brand name between 2 and 60 characters.";
  }
  if (category.length < 2 || category.length > 50) {
    errors.category = "Use a category between 2 and 50 characters.";
  }
  if (description.length < 10 || description.length > 800) {
    errors.description =
      "Add a description between 10 and 800 characters.";
  }

  const priceMatch = /^(0|[1-9]\d{0,6})(?:\.(\d{1,2}))?$/.exec(price);
  let priceSatang = 0;
  if (!priceMatch) {
    errors.price = "Enter a THB price with up to 2 decimals.";
  } else {
    const whole = Number(priceMatch[1]);
    const fraction = priceMatch[2]
      ? Number(priceMatch[2].padEnd(2, "0"))
      : 0;
    priceSatang = whole * 100 + fraction;
    if (priceSatang <= 0) {
      errors.price = "Price must be greater than ฿0.";
    } else if (priceSatang > 100_000_000) {
      errors.price = "Price must be ฿1,000,000 or less.";
    }
  }

  if (!isAdminProductFormStatus(input.status)) {
    errors.status = "Choose active or draft status.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      name,
      cardName: cardName || null,
      brand,
      category,
      description,
      priceSatang,
      status: input.status,
    },
  };
}

export function adminProductToForm(
  product: AdminProduct,
): AdminProductFormInput {
  return {
    name: product.name,
    cardName: product.cardName ?? "",
    brand: product.brand,
    category: product.category,
    description: product.description,
    price: formatAdminPriceInput(product.priceSatang),
    status: product.status === "draft" ? "draft" : "active",
  };
}

export function nextAdminProductId(products: AdminProduct[]): number {
  return Math.max(107, ...products.map((product) => product.id)) + 1;
}

export function addAdminProduct(
  products: AdminProduct[],
  input: AdminProductFormInput,
  now = new Date().toISOString(),
): AdminProductMutation {
  const validation = validateAdminProductForm(input);
  if (!validation.ok) {
    return {
      ok: false,
      message: "Fix the highlighted fields before adding the product.",
      errors: validation.errors,
    };
  }

  const product: AdminProduct = {
    ...validation.value,
    id: nextAdminProductId(products),
    image: PRODUCT_IMAGE_PLACEHOLDER,
    featuredRank: null,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ok: true,
    product,
    products: [product, ...products],
    message: `${product.name} was added to the demo catalog.`,
  };
}

export function editAdminProduct(
  products: AdminProduct[],
  id: number,
  input: AdminProductFormInput,
  now = new Date().toISOString(),
): AdminProductMutation {
  const existing = products.find((product) => product.id === id);
  if (!existing) {
    return { ok: false, message: "That demo product could not be found." };
  }
  if (existing.status === "retired") {
    return {
      ok: false,
      message: "Retired products keep their original identity and cannot be edited.",
    };
  }

  const validation = validateAdminProductForm(input);
  if (!validation.ok) {
    return {
      ok: false,
      message: "Fix the highlighted fields before saving.",
      errors: validation.errors,
    };
  }

  const product: AdminProduct = {
    ...existing,
    ...validation.value,
    updatedAt: now,
  };

  return {
    ok: true,
    product,
    products: products.map((item) => (item.id === id ? product : item)),
    message: `${product.name} was updated for this demo session.`,
  };
}

export function retireAdminProduct(
  products: AdminProduct[],
  id: number,
  now = new Date().toISOString(),
): AdminProductMutation {
  const existing = products.find((product) => product.id === id);
  if (!existing) {
    return { ok: false, message: "That demo product could not be found." };
  }
  if (existing.status === "retired") {
    return { ok: false, message: "That product is already retired." };
  }

  const product: AdminProduct = {
    ...existing,
    status: "retired",
    featuredRank: null,
    updatedAt: now,
  };

  return {
    ok: true,
    product,
    products: products.map((item) => (item.id === id ? product : item)),
    message: `${product.name} was retired in this demo session.`,
  };
}

export function filterAdminProducts(
  products: AdminProduct[],
  filters: AdminProductFilters = {},
): AdminProduct[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const status = filters.status ?? "all";
  const category = filters.category ?? "all";
  const sort = filters.sort ?? "updated-desc";

  return products
    .filter((product) => {
      const matchesSearch =
        search.length === 0 ||
        product.name.toLowerCase().includes(search) ||
        product.brand.toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search) ||
        String(product.id).includes(search);
      const matchesStatus = status === "all" || product.status === status;
      const matchesCategory =
        category === "all" || product.category === category;
      return matchesSearch && matchesStatus && matchesCategory;
    })
    .sort((a, b) => {
      if (sort === "name-asc") return a.name.localeCompare(b.name);
      if (sort === "price-asc") return a.priceSatang - b.priceSatang;
      if (sort === "price-desc") return b.priceSatang - a.priceSatang;
      return (
        b.updatedAt.localeCompare(a.updatedAt) ||
        a.name.localeCompare(b.name)
      );
    });
}
