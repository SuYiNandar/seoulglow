import type { Metadata } from "next";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import {
  authButtonClass,
  authLinkClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

export const metadata: Metadata = {
  title: "Access denied | SeoulGlow",
  description: "This SeoulGlow area requires administrator access.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UnauthorizedPage() {
  return (
    <AuthShell
      eyebrow="Protected area"
      title="This glow is for administrators."
      description="You are signed in, but your SeoulGlow profile does not have the administrator role. Customer shopping pages remain available."
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A94D6B]">
          Access denied
        </p>
        <h2 className="mt-2 font-serif text-3xl text-[#29252A]">
          Administrator access required
        </h2>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          The admin workspace and its API routes check your role in{" "}
          <code className="rounded bg-[#F5EBE8] px-1.5 py-0.5 text-xs text-[#704A58]">
            public.profiles
          </code>{" "}
          on the server. If you believe this is a mistake, ask an administrator
          to update your profile.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <Link href="/shop" className={authButtonClass}>
            Continue shopping
          </Link>
          <Link href="/" className={authSecondaryButtonClass}>
            Return home
          </Link>
        </div>
        <p className="mt-6 text-sm text-gray-600">
          Want to use a different account?{" "}
          <Link href="/login" className={authLinkClass}>
            Sign in again
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
