"use client";

import Link from "next/link";
import { announceAuthChange } from "@/lib/auth/auth-change";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthField from "@/components/auth/AuthField";
import AuthFormHeader from "@/components/auth/AuthFormHeader";
import AuthNotice from "@/components/auth/AuthNotice";
import { authButtonClass, authLinkClass } from "@/components/auth/styles";

type RegisterResponse = {
  ok?: boolean;
  error?: string;
  message?: string;
  needsEmailConfirmation?: boolean;
  redirectTo?: string | null;
};

export default function RegisterForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    announceAuthChange(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, email, password }),
      });
      const data = (await response.json().catch(() => ({}))) as RegisterResponse;

      if (!response.ok) {
        setError(data.error ?? "Could not create your account. Try again.");
        return;
      }

      if (data.needsEmailConfirmation) {
        setMessage(
          data.message ??
            "Check your inbox and confirm your email address, then sign in.",
        );
        setPassword("");
        setConfirmPassword("");
        return;
      }

      router.replace(
        typeof data.redirectTo === "string" ? data.redirectTo : "/",
      );
      router.refresh();
    } catch {
      setError("Could not reach the registration service. Try again.");
    } finally {
      announceAuthChange(false);
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <AuthFormHeader
        eyebrow="Join SeoulGlow"
        title="Create an account"
        description="New accounts start with the customer role. Admin access is assigned in your profile and verified on the server."
      />

      {message && <AuthNotice kind="info">{message}</AuthNotice>}

      {error && <AuthNotice kind="error">{error}</AuthNotice>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <AuthField
          id="register-name"
          name="displayName"
          label="Display name"
          type="text"
          autoComplete="name"
          maxLength={80}
          value={displayName}
          onChange={setDisplayName}
          placeholder="Your name"
        />

        <AuthField
          id="register-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />

        <AuthField
          id="register-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={password}
          onChange={setPassword}
          placeholder="At least 8 characters"
        />

        <AuthField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Repeat your password"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className={authButtonClass}
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        Already have an account?{" "}
        <Link href="/login" className={authLinkClass}>
          Sign in
        </Link>
      </p>
    </div>
  );
}
