import type {
  CheckoutErrors,
  CustomerDetails,
  CustomerField,
} from "@/lib/checkout-validation";

type CustomerFieldConfig = {
  name: CustomerField;
  label: string;
  type: "text" | "email" | "tel";
  autoComplete: string;
  placeholder: string;
};

export const customerFields: CustomerFieldConfig[] = [
  {
    name: "fullName",
    label: "Full Name",
    type: "text",
    autoComplete: "name",
    placeholder: "Enter your full name",
  },
  {
    name: "email",
    label: "Email Address",
    type: "email",
    autoComplete: "email",
    placeholder: "you@example.com",
  },
  {
    name: "phone",
    label: "Phone Number",
    type: "tel",
    autoComplete: "tel",
    placeholder: "+66 81 234 5678",
  },
  {
    name: "address",
    label: "Shipping Address",
    type: "text",
    autoComplete: "street-address",
    placeholder: "Street, building, room number",
  },
  {
    name: "city",
    label: "City / Province",
    type: "text",
    autoComplete: "address-level2",
    placeholder: "Your city or province",
  },
  {
    name: "postalCode",
    label: "Postal Code",
    type: "text",
    autoComplete: "postal-code",
    placeholder: "10200, SW1A 1AA or 12345-6789",
  },
];

export const emptyCustomer: CustomerDetails = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  postalCode: "",
};

export function getFirstInvalidCustomerField(
  errors: CheckoutErrors,
): CustomerField | undefined {
  return customerFields.find((field) => errors[field.name])?.name;
}
