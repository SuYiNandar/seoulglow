import type { ChangeEvent } from "react";
import { customerFields } from "@/lib/checkout/fields";
import type {
  CheckoutErrors,
  CustomerDetails,
  CustomerField,
} from "@/lib/checkout-validation";

type CheckoutFieldsMarkupProps = {
  customer: CustomerDetails;
  fieldErrors: CheckoutErrors;
  isPlacing: boolean;
  onChange: (field: CustomerField, value: string) => void;
  onBlur: (field: CustomerField) => void;
};

export function renderCheckoutFields({
  customer,
  fieldErrors,
  isPlacing,
  onChange,
  onBlur,
}: CheckoutFieldsMarkupProps) {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2">
      {customerFields.map((field) => {
        const fieldError = fieldErrors[field.name];
        const inputProps = {
          id: field.name,
          name: field.name,
          autoComplete: field.autoComplete,
          required: true,
          disabled: isPlacing,
          value: customer[field.name],
          placeholder: field.placeholder,
          "aria-invalid": Boolean(fieldError),
          "aria-describedby": fieldError ? `${field.name}-error` : undefined,
          onChange: (
            event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => onChange(field.name, event.target.value),
          onBlur: () => onBlur(field.name),
          className: `w-full min-w-0 rounded-xl border px-4 py-3 outline-none focus:border-[#C76E8B] disabled:opacity-60 ${
            fieldError ? "border-red-500 bg-red-50/30" : "border-pink-100"
          }`,
        };

        return (
          <div
            key={field.name}
            className={
              field.name === "fullName" || field.name === "address"
                ? "min-w-0 sm:col-span-2"
                : "min-w-0"
            }
          >
            <label
              htmlFor={field.name}
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              {field.label}
            </label>
            {field.name === "address" ? (
              <textarea {...inputProps} rows={3} />
            ) : (
              <input {...inputProps} type={field.type} />
            )}
            {fieldError && (
              <p
                id={`${field.name}-error`}
                role="alert"
                className="mt-2 text-sm text-red-700"
              >
                {fieldError}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
