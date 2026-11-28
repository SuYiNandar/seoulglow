import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "./register-form";

export const metadata: Metadata = {
  title: "Create account | SeoulGlow",
  description: "Create a SeoulGlow customer account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="SeoulGlow Account"
      title="Your beauty shelf, remembered."
      description="Create an account for secure access to the storefront. New accounts are customers until an administrator changes the role in Supabase."
    >
      <RegisterForm />
    </AuthShell>
  );
}
