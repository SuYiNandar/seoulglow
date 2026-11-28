import type { ReactNode } from "react";
import { authInputClass, authLabelClass } from "./styles";

type AuthFieldProps = {
  id: string;
  name: string;
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  action?: ReactNode;
};

export default function AuthField({
  id,
  name,
  label,
  type,
  autoComplete,
  value,
  onChange,
  placeholder,
  required = true,
  minLength,
  maxLength,
  action,
}: AuthFieldProps) {
  const labelNode = (
    <label htmlFor={id} className={authLabelClass}>
      {label}
    </label>
  );

  return (
    <div>
      {action ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {labelNode}
          {action}
        </div>
      ) : (
        labelNode
      )}
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={authInputClass}
        placeholder={placeholder}
      />
    </div>
  );
}
