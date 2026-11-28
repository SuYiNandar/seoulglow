import type {
  AdminCustomer,
  AdminCustomerStatus,
  AdminOrder,
} from "@/data/admin-demo";
import { adminCustomerStatusLabels } from "./labels";
import type {
  AdminCustomerFilters,
  AdminCustomerMutation,
  AdminCustomerSummary,
} from "./types";

export function getAdminCustomerSummaries(
  customers: AdminCustomer[],
  orders: AdminOrder[],
): AdminCustomerSummary[] {
  return customers.map((customer) => {
    const customerOrders = orders.filter(
      (order) => order.customerId === customer.id,
    );
    const lastOrderAt =
      customerOrders.length === 0
        ? null
        : customerOrders
            .map((order) => order.createdAt)
            .sort((a, b) => b.localeCompare(a))[0];

    return {
      ...customer,
      orderCount: customerOrders.length,
      spentSatang: customerOrders
        .filter((order) => order.status !== "cancelled")
        .reduce((total, order) => total + order.totalSatang, 0),
      lastOrderAt,
    };
  });
}

export function filterAdminCustomers(
  customers: AdminCustomerSummary[],
  filters: AdminCustomerFilters = {},
): AdminCustomerSummary[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  const status = filters.status ?? "all";
  const sort = filters.sort ?? "joined-desc";

  return customers
    .filter((customer) => {
      const matchesSearch =
        search.length === 0 ||
        customer.name.toLowerCase().includes(search) ||
        customer.email.toLowerCase().includes(search) ||
        customer.id.toLowerCase().includes(search);
      const matchesStatus = status === "all" || customer.status === status;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sort === "spend-desc") return b.spentSatang - a.spentSatang;
      if (sort === "name-asc") return a.name.localeCompare(b.name);
      return b.joinedAt.localeCompare(a.joinedAt);
    });
}

export function updateAdminCustomerStatus(
  customers: AdminCustomer[],
  id: string,
  status: AdminCustomerStatus,
): AdminCustomerMutation {
  const existing = customers.find((customer) => customer.id === id);
  if (!existing) {
    return { ok: false, message: "That demo customer could not be found." };
  }
  if (existing.status === status) {
    return {
      ok: false,
      message: `${existing.name} is already ${adminCustomerStatusLabels[status].toLowerCase()}.`,
    };
  }

  const customer: AdminCustomer = { ...existing, status };
  return {
    ok: true,
    customer,
    customers: customers.map((item) => (item.id === id ? customer : item)),
    message: `${customer.name} is now ${adminCustomerStatusLabels[status].toLowerCase()} in the demo directory.`,
  };
}
