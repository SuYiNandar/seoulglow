import type { Metadata } from "next";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "./reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password | SeoulGlow",
  description: "Set a new password for your SeoulGlow account.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Set a password you trust."
      description="Use at least 8 characters. The recovery session is removed after the update, so the next sign-in proves the new password works."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
