"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthField from "@/components/auth/AuthField";
import AuthFormHeader from "@/components/auth/AuthFormHeader";
import AuthNotice from "@/components/auth/AuthNotice";
import { authButtonClass, authLinkClass } from "@/components/auth/styles";

type ForgotPasswordResponse = {
  ok?: boolean;
  error?: string;
  message?: string;
};

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json().catch(() => ({}))) as
        | ForgotPasswordResponse
        | undefined;

      if (!response.ok) {
        setError(data?.error ?? "Could not send the reset email. Try again.");
        return;
      }

      setMessage(
        data?.message ??
          "If an account exists for that email, a password-reset link is on its way.",
      );
    } catch {
      setError("Could not reach the password-reset service. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <AuthFormHeader
        eyebrow="Account recovery"
        title="Reset your password"
        description="Enter the email address on your account. We will send a secure reset link if the account exists."
      />

      {message && <AuthNotice kind="info">{message}</AuthNotice>}

      {error && <AuthNotice kind="error">{error}</AuthNotice>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <AuthField
          id="forgot-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className={authButtonClass}
        >
          {isSubmitting ? "Sending reset link..." : "Send reset link"}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        Remembered it?{" "}
        <Link href="/login" className={authLinkClass}>
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
