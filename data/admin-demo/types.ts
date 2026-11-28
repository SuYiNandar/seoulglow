export const ADMIN_PRODUCT_STATUSES = ["active", "draft", "retired"] as const;
export const ADMIN_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export const ADMIN_CUSTOMER_STATUSES = ["active", "inactive"] as const;

export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUSES)[number];
export type AdminOrderStatus = (typeof ADMIN_ORDER_STATUSES)[number];
export type AdminCustomerStatus = (typeof ADMIN_CUSTOMER_STATUSES)[number];
export type AdminOrderSource = "web_demo" | "legacy_import";

export type AdminProduct = {
  id: number;
  name: string;
  cardName: string | null;
  brand: string;
  category: string;
  description: string;
  priceSatang: number;
  status: AdminProductStatus;
  featuredRank: number | null;
  image: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  status: AdminCustomerStatus;
};

export type AdminOrderItem = {
  productId: number;
  name: string;
  quantity: number;
  unitPriceSatang: number;
  lineTotalSatang: number;
};

export type AdminOrder = {
  orderNumber: string;
  customerId: string;
  customerName: string;
  createdAt: string;
  updatedAt: string;
  status: AdminOrderStatus;
  source: AdminOrderSource;
  items: AdminOrderItem[];
  totalItems: number;
  subtotalSatang: number;
  shippingSatang: number;
  totalSatang: number;
};

export type AdminReview = {
  id: string;
  productId: number;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isHidden: boolean;
};
