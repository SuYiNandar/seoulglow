import { adminDemoCustomers } from "@/data/admin-demo/customers";
import type { RegisteredCustomer } from "./types";

// Display-only samples. Never create Auth users or insert these into public.profiles.
export function getDemoCustomerProfiles(): RegisteredCustomer[] {
  return adminDemoCustomers.map(customer => ({
    id: customer.id,
    name: customer.name,
    email: customer.email,
    joinedAt: customer.joinedAt,
    source: "demo" as const,
  }));
}
