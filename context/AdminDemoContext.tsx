"use client";

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import {
  adminDemoCustomers,
  adminDemoOrders,
  adminDemoProducts,
  adminDemoReviews,
  type AdminCustomer,
  type AdminCustomerStatus,
  type AdminOrder,
  type AdminOrderStatus,
  type AdminProduct,
  type AdminReview,
} from "@/data/admin-demo";
import {
  addAdminProduct as applyAddProduct,
  editAdminProduct as applyEditProduct,
  retireAdminProduct as applyRetireProduct,
  updateAdminCustomerStatus as applyCustomerStatus,
  updateAdminOrderStatus as applyOrderStatus,
  updateAdminReviewVisibility as applyReviewVisibility,
  type AdminProductFieldErrors,
  type AdminProductFormInput,
} from "@/lib/admin-demo";

export type AdminActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string; errors?: AdminProductFieldErrors };

type AdminDemoContextValue = {
  products: AdminProduct[];
  customers: AdminCustomer[];
  orders: AdminOrder[];
  reviews: AdminReview[];
  addProduct: (input: AdminProductFormInput) => AdminActionResult;
  editProduct: (
    id: number,
    input: AdminProductFormInput,
  ) => AdminActionResult;
  retireProduct: (id: number) => AdminActionResult;
  updateOrderStatus: (
    orderNumber: string,
    status: AdminOrderStatus,
  ) => AdminActionResult;
  updateCustomerStatus: (
    id: string,
    status: AdminCustomerStatus,
  ) => AdminActionResult;
  updateReviewVisibility: (
    id: string,
    isHidden: boolean,
  ) => AdminActionResult;
};

const AdminDemoContext = createContext<AdminDemoContextValue | null>(null);

function cloneOrders(): AdminOrder[] {
  return adminDemoOrders.map((order) => ({
    ...order,
    items: order.items.map((item) => ({ ...item })),
  }));
}

export function AdminDemoProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<AdminProduct[]>(() =>
    adminDemoProducts.map((product) => ({ ...product })),
  );
  const [customers, setCustomers] = useState<AdminCustomer[]>(() =>
    adminDemoCustomers.map((customer) => ({ ...customer })),
  );
  const [orders, setOrders] = useState<AdminOrder[]>(cloneOrders);
  const [reviews, setReviews] = useState<AdminReview[]>(() =>
    adminDemoReviews.map((review) => ({ ...review })),
  );

  function addProduct(input: AdminProductFormInput): AdminActionResult {
    const result = applyAddProduct(products, input);
    if (!result.ok) {
      return {
        ok: false,
        message: result.message,
        errors: result.errors,
      };
    }
    setProducts(result.products);
    return { ok: true, message: result.message };
  }

  function editProduct(
    id: number,
    input: AdminProductFormInput,
  ): AdminActionResult {
    const result = applyEditProduct(products, id, input);
    if (!result.ok) {
      return {
        ok: false,
        message: result.message,
        errors: result.errors,
      };
    }
    setProducts(result.products);
    return { ok: true, message: result.message };
  }

  function retireProduct(id: number): AdminActionResult {
    const result = applyRetireProduct(products, id);
    if (!result.ok) return { ok: false, message: result.message };
    setProducts(result.products);
    return { ok: true, message: result.message };
  }

  function updateOrderStatus(
    orderNumber: string,
    status: AdminOrderStatus,
  ): AdminActionResult {
    const result = applyOrderStatus(orders, orderNumber, status);
    if (!result.ok) return { ok: false, message: result.message };
    setOrders(result.orders);
    return { ok: true, message: result.message };
  }

  function updateCustomerStatus(
    id: string,
    status: AdminCustomerStatus,
  ): AdminActionResult {
    const result = applyCustomerStatus(customers, id, status);
    if (!result.ok) return { ok: false, message: result.message };
    setCustomers(result.customers);
    return { ok: true, message: result.message };
  }

  function updateReviewVisibility(
    id: string,
    isHidden: boolean,
  ): AdminActionResult {
    const result = applyReviewVisibility(reviews, id, isHidden);
    if (!result.ok) return { ok: false, message: result.message };
    setReviews(result.reviews);
    return { ok: true, message: result.message };
  }

  return (
    <AdminDemoContext.Provider
      value={{
        products,
        customers,
        orders,
        reviews,
        addProduct,
        editProduct,
        retireProduct,
        updateOrderStatus,
        updateCustomerStatus,
        updateReviewVisibility,
      }}
    >
      {children}
    </AdminDemoContext.Provider>
  );
}

export function useAdminDemo() {
  const context = useContext(AdminDemoContext);
  if (!context) {
    throw new Error("useAdminDemo must be used inside AdminDemoProvider");
  }
  return context;
}
