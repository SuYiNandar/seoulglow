"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import LogoutButton from "@/components/auth/LogoutButton";

type AdminIconName =
  | "overview"
  | "products"
  | "orders"
  | "customers"
  | "reviews";

const adminNav: {
  label: string;
  href: string;
  icon: AdminIconName;
}[] = [
  { label: "Overview", href: "/admin", icon: "overview" },
  { label: "Products", href: "/admin/products", icon: "products" },
  { label: "Orders", href: "/admin/orders", icon: "orders" },
  { label: "Customers", href: "/admin/customers", icon: "customers" },
  { label: "Reviews", href: "/admin/reviews", icon: "reviews" },
];

function AdminNavIcon({ name }: { name: AdminIconName }) {
  const shared = {
    viewBox: "0 0 24 24",
    className: "h-[18px] w-[18px] shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (name === "overview") {
    return (
      <svg {...shared}>
        <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.5" />
        <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.5" />
        <rect x="14" y="14" width="6.5" height="6.5" rx="1.5" />
      </svg>
    );
  }

  if (name === "products") {
    return (
      <svg {...shared}>
        <path d="M5 8.5h14l-1 11H6l-1-11Z" />
        <path d="M9 9V6.5a3 3 0 0 1 6 0V9" />
      </svg>
    );
  }

  if (name === "orders") {
    return (
      <svg {...shared}>
        <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2v-17Z" />
        <path d="M9 8h6M9 12h6M9 16h3" />
      </svg>
    );
  }

  if (name === "customers") {
    return (
      <svg {...shared}>
        <circle cx="9" cy="8" r="3.2" />
        <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
        <path d="M15.5 5.4a3.2 3.2 0 0 1 0 5.9M17 14.5a5.5 5.5 0 0 1 3.5 5.5" />
      </svg>
    );
  }

  return (
    <svg {...shared}>
      <path d="m12 3.7 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8L12 3.7Z" />
    </svg>
  );
}

function isActivePath(pathname: string, href: string) {
  return href === "/admin"
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isCustomerDirectory = pathname === "/admin/customers";
  const isReviewDirectory = pathname === "/admin/reviews";
  const currentLabel =
    adminNav.find((item) => isActivePath(pathname, item.href))?.label ??
    "Admin";

  return (
    <div className="min-h-screen bg-[#F6F0EC] text-[#2D2529]">
      <a
        href="#admin-main"
        className="fixed left-4 top-4 z-[70] -translate-y-24 rounded-xl bg-[#2B2226] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform focus:translate-y-0"
      >
        Skip to admin content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-white/10 bg-[#2B2226] px-5 py-7 text-[#F7ECE9] lg:flex">
        <Link href="/admin" className="flex items-center gap-3 px-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D7A4B4] font-serif text-2xl font-semibold text-[#2B2226]">
            S
          </span>
          <span>
            <span className="block text-xl font-semibold tracking-[-0.01em]">
              SeoulGlow
            </span>
            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CEA8B5]">
              Admin studio
            </span>
          </span>
        </Link>

        <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3.5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#E9C7D2]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C7DDBB]" />
            {isCustomerDirectory || isReviewDirectory ? "Read-only directory" : "Demo workspace"}
          </p>
          <p className="mt-2 text-xs leading-5 text-[#BFAEAB]">
            {isCustomerDirectory ? "Registered customer profiles and labelled demo samples. Account changes are not available here." : isReviewDirectory ? "Shared customer feedback and labelled read-only demo reviews." : "In-memory sample data only. Changes reset on reload."}
          </p>
        </div>

        <nav className="mt-8 flex-1" aria-label="Admin sections">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#AF9B97]">
            Workspace
          </p>
          <div className="mt-3 space-y-1">
            {adminNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#F4E8E6] text-[#442B35] shadow-sm"
                      : "text-[#CDBEBA] hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <AdminNavIcon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="mt-6 border-t border-white/10 pt-5">
          <Link
            href="/"
            className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-sm font-medium text-[#E5D6D2] transition-colors hover:bg-white/5 hover:text-white"
          >
            View storefront
            <span aria-hidden="true">↗</span>
          </Link>
          <p className="mt-3 px-3 text-[11px] leading-5 text-[#AF9B97]">
            Product and image saves use Supabase when available. The customer directory reads registered profiles. Customer reviews are shared, with labelled sample feedback. Order and dashboard demos use isolated sample data and reset when the page reloads. Only signed-in administrators can open this workspace.
          </p>
        </div>
      </aside>

      <div className="min-w-0 lg:pl-72">
        <header className="sticky top-0 z-30 border-b border-[#E6D9D3] bg-[#FBF7F4]/95 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/admin"
                className="flex items-center gap-2.5 lg:hidden"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2B2226] font-serif text-lg font-semibold text-[#F4D9E2]">
                  S
                </span>
                <span className="text-base font-semibold text-[#2D2529]">
                  SeoulGlow
                </span>
              </Link>
              <div className="hidden items-center gap-2 lg:flex">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#786761]">
                  Admin
                </span>
                <span className="text-[#C6B7B1]" aria-hidden="true">
                  /
                </span>
                <span className="text-sm font-medium text-[#57454B]">
                  {currentLabel}
                </span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="hidden rounded-full border border-[#DCC9BC] bg-[#FAF2E8] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7B5E3F] sm:inline-flex">
                {isCustomerDirectory ? "Customer profiles" : isReviewDirectory ? "Shared reviews" : "Simulated data"}
              </span>
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-[#7A5563] transition-colors hover:bg-[#F2E6E2] hover:text-[#57333F]"
              >
                Storefront
                <span aria-hidden="true">↗</span>
              </Link>
              <LogoutButton
                className="inline-flex min-h-11 items-center rounded-xl border border-[#DCC9BC] px-3 text-sm font-semibold text-[#7A5563] transition-colors hover:bg-[#F2E6E2] hover:text-[#57333F] disabled:opacity-60"
              />
            </div>
          </div>

          <nav
            aria-label="Admin sections"
            className="flex gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:hidden"
          >
            {adminNav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors ${
                    active
                      ? "bg-[#2B2226] text-white"
                      : "bg-white/70 text-[#725E63] hover:bg-[#F2E6E2]"
                  }`}
                >
                  <AdminNavIcon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main
          id="admin-main"
          className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <div className="rounded-2xl border border-[#DFC8B9] bg-[#FAF0E7] px-4 py-3.5 text-sm leading-6 text-[#6F503E] sm:px-5">
            <span className="mr-2 inline-flex rounded-full bg-[#2B2226] px-2.5 py-1 align-middle text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F7E9E5]">
              Admin workspace
            </span>
            {isCustomerDirectory ? "Registered profiles are read from Supabase. Demo profiles are labelled display-only samples, not sign-in accounts. Account status and account-linked order totals are not available." : isReviewDirectory ? "Customer feedback is shared with product pages. Demo reviews are labelled samples. This directory is read-only under the current database permissions." : "Products and images persist when Supabase is available. Customers and reviews use shared services. Orders and dashboard metrics remain isolated demo data and reset when the page reloads."}
          </div>
          <div className="mt-6 sm:mt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
