"use client";

import Link from "next/link";
import LogoutButton from "@/components/auth/LogoutButton";
import { useSessionUser } from "@/lib/auth/use-session-user";

const navLinkClass =
  "inline-flex min-h-11 items-center px-2 text-sm text-gray-700 transition hover:text-[#A94D6B] sm:text-base";

export default function AuthNav() {
  const user = useSessionUser();

  if (user === undefined) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex min-h-11 items-center px-2 text-sm text-transparent sm:text-base"
      >
        Account
      </span>
    );
  }

  if (!user) {
    return (
      <>
        <Link href="/login" className={navLinkClass}>
          Sign in
        </Link>
        <Link href="/register" className={navLinkClass}>
          Register
        </Link>
      </>
    );
  }

  return (
    <>
      {user.role === "admin" && (
        <Link href="/admin" className={navLinkClass}>
          Admin
        </Link>
      )}
      <LogoutButton
        className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-[#A94D6B] transition hover:text-[#7C3049] sm:text-base"
        label="Sign out"
      />
    </>
  );
}
