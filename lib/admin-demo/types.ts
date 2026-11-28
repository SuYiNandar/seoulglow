import type {
  AdminCustomer,
  AdminCustomerStatus,
  AdminOrder,
  AdminOrderSource,
  AdminOrderStatus,
  AdminProduct,
  AdminProductStatus,
  AdminReview,
} from "@/data/admin-demo";

export type AdminProductFormStatus = "active" | "draft";

export type AdminProductFormInput = {
  name: string;
  cardName: string;
  brand: string;
  category: string;
  description: string;
  price: string;
  status: AdminProductFormStatus;
};

export type AdminProductFieldErrors = Partial<
  Record<keyof AdminProductFormInput, string>
>;

type AdminProductDraft = Omit<
  AdminProduct,
  "id" | "image" | "featuredRank" | "createdAt" | "updatedAt"
>;

export type AdminProductValidation =
  | { ok: true; value: AdminProductDraft }
  | { ok: false; errors: AdminProductFieldErrors };

export type AdminProductMutation =
  | { ok: true; products: AdminProduct[]; product: AdminProduct; message: string }
  | {
      ok: false;
      message: string;
      errors?: AdminProductFieldErrors;
    };

export type AdminProductSort =
  | "updated-desc"
  | "name-asc"
  | "price-asc"
  | "price-desc";

export type AdminProductFilters = {
  search?: string;
  status?: AdminProductStatus | "all";
  category?: string;
  sort?: AdminProductSort;
};

export type AdminOrderSort = "newest" | "oldest" | "total-desc";

export type AdminOrderFilters = {
  search?: string;
  status?: AdminOrderStatus | "all";
  source?: AdminOrderSource | "all";
  sort?: AdminOrderSort;
};

export type AdminOrderMutation =
  | { ok: true; orders: AdminOrder[]; order: AdminOrder; message: string }
  | { ok: false; message: string };

export type AdminCustomerSort = "joined-desc" | "spend-desc" | "name-asc";

export type AdminCustomerSummary = AdminCustomer & {
  orderCount: number;
  spentSatang: number;
  lastOrderAt: string | null;
};

export type AdminCustomerFilters = {
  search?: string;
  status?: AdminCustomerStatus | "all";
  sort?: AdminCustomerSort;
};

export type AdminCustomerMutation =
  | { ok: true; customers: AdminCustomer[]; customer: AdminCustomer; message: string }
  | { ok: false; message: string };

export type AdminReviewSort = "newest" | "oldest" | "rating-desc";

export type AdminReviewFilters = {
  search?: string;
  rating?: number | "all";
  visibility?: "all" | "visible" | "hidden";
  sort?: AdminReviewSort;
};

export type AdminReviewMutation =
  | { ok: true; reviews: AdminReview[]; review: AdminReview; message: string }
  | { ok: false; message: string };

export type AdminTopProduct = {
  productId: number;
  name: string;
  quantity: number;
  revenueSatang: number;
};

export type AdminDashboardMetrics = {
  revenueSatang: number;
  averageOrderSatang: number;
  orderCount: number;
  activeOrderCount: number;
  pendingOrderCount: number;
  deliveredOrderCount: number;
  cancelledOrderCount: number;
  customerCount: number;
  activeCustomerCount: number;
  productCount: number;
  activeProductCount: number;
  draftProductCount: number;
  retiredProductCount: number;
  reviewCount: number;
  hiddenReviewCount: number;
  averageRating: number;
  statusCounts: Record<AdminOrderStatus, number>;
  topProducts: AdminTopProduct[];
};

export type AdminReviewMetrics = {
  reviewCount: number;
  visibleCount: number;
  hiddenCount: number;
  averageRating: number;
  lowRatingCount: number;
};
