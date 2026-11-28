export type CustomerDetails = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
};

export type CustomerField = keyof CustomerDetails;
export type CheckoutErrors = Partial<Record<CustomerField, string>>;

export function validateCheckout(customer: CustomerDetails) {
  const values: CustomerDetails = {
    fullName: customer.fullName.trim(),
    email: customer.email.trim(),
    phone: customer.phone.trim(),
    address: customer.address.trim(),
    city: customer.city.trim(),
    postalCode: customer.postalCode.trim(),
  };
  const errors: CheckoutErrors = {};

  // Names and addresses may use any language; do not impose an English-name pattern.
  if (!values.fullName) errors.fullName = "Enter your full name.";
  if (!values.email) {
    errors.email = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(values.email)) {
    errors.email = "Enter an email address such as name@example.com.";
  }

  // Accept local numbers, + country codes and 00 international prefixes.
  const phoneDigits = values.phone.replace(/\D/g, "");
  const nationalAndCountryDigits = phoneDigits.startsWith("00") ? phoneDigits.slice(2) : phoneDigits;
  if (!values.phone) {
    errors.phone = "Enter your phone number.";
  } else if (!/^\+?[0-9\s().-]+$/u.test(values.phone) ||
    nationalAndCountryDigits.length < 7 || nationalAndCountryDigits.length > 15 ||
    /^(\d)\1+$/.test(nationalAndCountryDigits)) {
    errors.phone = "Enter a phone number with 7–15 digits. You can include a leading +, spaces, parentheses, dots or hyphens.";
  }

  if (!values.address) errors.address = "Enter your shipping address.";
  if (!values.city) errors.city = "Enter your city or province.";
  if (!values.postalCode) {
    errors.postalCode = "Enter your postal code.";
  } else if (!/^[A-Za-z0-9][A-Za-z0-9 -]{0,10}[A-Za-z0-9]$/.test(values.postalCode) ||
    !/[0-9]/.test(values.postalCode)) {
    errors.postalCode = "Enter a postal code of 2–12 characters, including a number. Letters, spaces and hyphens are allowed.";
  }

  return { values, errors };
}
