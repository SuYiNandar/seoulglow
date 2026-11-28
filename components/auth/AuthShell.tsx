import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/components/Navbar";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export default function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-[#FFF9F7]">
      <Navbar />
      <section className="mx-auto grid max-w-5xl items-start gap-8 px-6 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
        <div className="rounded-3xl bg-[#F2ECE5] px-6 py-8 sm:px-8 lg:sticky lg:top-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A94D6B]">
            {eyebrow}
          </p>
          <h1 className="mt-4 font-serif text-4xl leading-tight text-[#29252A] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-gray-600">
            {description}
          </p>
          <ul className="mt-7 space-y-3 text-sm text-[#5F4B52]">
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A94D6B]"
              />
              Secure cookie-based sessions refresh on every request.
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A94D6B]"
              />
              Admin access is checked on the server against your profile role.
            </li>
            <li className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A94D6B]"
              />
              Your cart, wishlist, and storefront pages stay available.
            </li>
          </ul>
          <Link
            href="/"
            className="mt-8 inline-flex min-h-11 items-center text-sm font-medium text-[#A94D6B] hover:underline"
          >
            ← Back to SeoulGlow
          </Link>
        </div>
        <div className="rounded-3xl border border-[#EADBD5] bg-white p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </section>
    </main>
  );
}
