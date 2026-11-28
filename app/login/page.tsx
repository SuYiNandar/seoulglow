import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Sign in | SeoulGlow",
  description: "Sign in to your SeoulGlow account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="SeoulGlow Account"
      title="A secure way back to your glow."
      description="Customer accounts and the SeoulGlow admin workspace share one secure sign-in. Your role is checked on the server before any admin page or API responds."
    >
      <Suspense fallback={<p className="text-sm text-gray-600">Loading sign-in form...</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
