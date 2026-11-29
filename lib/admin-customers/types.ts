export type RegisteredCustomer = {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  source: "database" | "demo";
};

export type CustomerSort = "joined-desc" | "name-asc";

export function filterRegisteredCustomers(customers: RegisteredCustomer[], search: string, sort: CustomerSort) {
  const query = search.trim().toLowerCase();
  return customers.filter(customer => [customer.name, customer.email, customer.id]
    .some(value => value.toLowerCase().includes(query)))
    .sort((a, b) => sort === "name-asc"
      ? a.name.localeCompare(b.name)
      : b.joinedAt.localeCompare(a.joinedAt) || a.id.localeCompare(b.id));
}
