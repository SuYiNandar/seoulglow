import type { ReactNode } from "react";

export const adminCardClass =
  "rounded-2xl border border-[#E9DDD7] bg-[#FFFDFB] shadow-[0_8px_30px_rgba(64,42,48,0.04)]";

export const adminInputClass =
  "min-h-11 w-full rounded-xl border border-[#E3D6D0] bg-white px-3.5 py-2.5 text-sm text-[#2D2529] shadow-sm outline-none transition placeholder:text-[#9B8D88] focus:border-[#B8637E] focus:ring-4 focus:ring-[#D8A4B4]/20 disabled:cursor-not-allowed disabled:bg-[#F4EEEB] disabled:text-[#81736E]";

export const adminPrimaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#8E3F5A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#7B334B] disabled:cursor-not-allowed disabled:opacity-50";

export const adminSecondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#D9C7BF] bg-white px-4 py-2.5 text-sm font-semibold text-[#5A434B] shadow-sm transition-colors hover:border-[#B98C99] hover:bg-[#FCF6F4] disabled:cursor-not-allowed disabled:opacity-50";

export const adminGhostButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#7B5563] transition-colors hover:bg-[#F4E8E5] hover:text-[#5F3746] disabled:cursor-not-allowed disabled:opacity-50";

export const adminDangerButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E6B9B5] bg-[#FFF7F6] px-4 py-2.5 text-sm font-semibold text-[#9E3E38] transition-colors hover:bg-[#FCEAE8] disabled:cursor-not-allowed disabled:opacity-50";

type AdminPageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
  actions?: ReactNode;
};

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#954F65]">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.02em] text-[#2D2529] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#73645F]">
          {description}
        </p>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}

type AdminStatCardProps = {
  label: string;
  value: string;
  detail: string;
  tone?: "rose" | "sage" | "sand" | "plum";
};

const statTones = {
  rose: "text-[#9C4663]",
  sage: "text-[#3F7355]",
  sand: "text-[#846348]",
  plum: "text-[#6B4A69]",
};

export function AdminStatCard({
  label,
  value,
  detail,
  tone = "rose",
}: AdminStatCardProps) {
  return (
    <div className={`${adminCardClass} min-w-0 p-5`}>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8A7872]">
        {label}
      </p>
      <p
        className={`mt-3 break-words font-serif text-3xl font-semibold tracking-[-0.02em] ${statTones[tone]}`}
      >
        {value}
      </p>
      <p className="mt-2 text-sm leading-5 text-[#7B6C67]">{detail}</p>
    </div>
  );
}

type AdminFieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
};

export function AdminField({
  label,
  htmlFor,
  error,
  hint,
  children,
  className = "",
}: AdminFieldProps) {
  return (
    <div className={className}>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-semibold text-[#4B3A40]"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          className="mt-1.5 text-xs font-medium text-[#A33E36]"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${htmlFor}-hint`}
          className="mt-1.5 text-xs leading-5 text-[#877771]"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type AdminFeedbackProps = {
  result: { ok: boolean; message: string } | null;
};

export function AdminFeedback({ result }: AdminFeedbackProps) {
  if (!result) return null;
  return (
    <div
      role={result.ok ? "status" : "alert"}
      aria-live={result.ok ? "polite" : "assertive"}
      className={`rounded-xl border px-4 py-3 text-sm leading-5 ${
        result.ok
          ? "border-[#BFD8C8] bg-[#EFF7F1] text-[#2D6548]"
          : "border-[#E8BBB6] bg-[#FFF5F4] text-[#963E37]"
      }`}
    >
      {result.message}
    </div>
  );
}

type AdminEmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function AdminEmptyState({
  title,
  description,
  action,
}: AdminEmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D9C8C0] bg-[#FCF8F6] px-6 py-12 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E1D0C8] bg-white text-[#954F65]">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      </span>
      <h2 className="mt-4 font-serif text-xl font-semibold text-[#332A2E]">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#7B6C67]">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
