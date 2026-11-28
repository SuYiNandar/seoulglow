"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthField from "@/components/auth/AuthField";
import AuthFormHeader from "@/components/auth/AuthFormHeader";
import AuthNotice from "@/components/auth/AuthNotice";
import { authButtonClass, authLinkClass } from "@/components/auth/styles";

type UpdatePasswordResponse = {
  ok?: boolean;
  error?: string;
  redirectTo?: string;
};

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => ({}))) as
        | UpdatePasswordResponse
        | undefined;

      if (!response.ok) {
        setError(
          data?.error ??
            "Could not update your password. Request a new reset link.",
        );
        return;
      }

      router.replace(
        typeof data?.redirectTo === "string"
          ? data.redirectTo
          : "/login?message=password-updated",
      );
      router.refresh();
    } catch {
      setError("Could not reach the password-update service. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <AuthFormHeader
        eyebrow="Account recovery"
        title="Choose a new password"
        description="This page only works after opening a valid Supabase password-reset link. You will be signed out after the password changes."
      />

      {error && <AuthNotice kind="error">{error}</AuthNotice>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <AuthField
          id="reset-password"
          name="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={password}
          onChange={setPassword}
          placeholder="At least 8 characters"
        />

        <AuthField
          id="reset-confirm-password"
          name="confirmPassword"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Repeat your new password"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className={authButtonClass}
        >
          {isSubmitting ? "Updating password..." : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        Need a new link?{" "}
        <Link href="/forgot-password" className={authLinkClass}>
          Request another email
        </Link>
      </p>
    </div>
  );
}
