"use client";

import Link from "next/link";
import { announceAuthChange } from "@/lib/auth/auth-change";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import AuthField from "@/components/auth/AuthField";
import AuthFormHeader from "@/components/auth/AuthFormHeader";
import AuthNotice from "@/components/auth/AuthNotice";
import {
  loginErrorMessages,
  loginInfoMessages,
} from "@/components/auth/form-messages";
import { authButtonClass, authLinkClass } from "@/components/auth/styles";

type LoginResponse = {
  ok?: boolean;
  error?: string;
  role?: "admin" | "customer";
  redirectTo?: string;
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "";
  const errorCode = searchParams.get("error") ?? "";
  const infoCode = searchParams.get("message") ?? "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(loginErrorMessages[errorCode] ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    announceAuthChange(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          next: nextPath || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as LoginResponse;

      if (!response.ok) {
        setError(
          data.error ?? "Could not sign in. Check your details and try again.",
        );
        return;
      }

      const redirectTo =
        typeof data.redirectTo === "string" ? data.redirectTo : "/";
      router.replace(redirectTo);
      router.refresh();
    } catch {
      setError("Could not reach the sign-in service. Try again.");
    } finally {
      announceAuthChange(false);
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <AuthFormHeader
        eyebrow="Welcome back"
        title="Sign in"
        description="Sign in as a customer to continue shopping, or as an administrator to open the protected workspace."
      />

      {loginInfoMessages[infoCode] && (
        <AuthNotice kind="info">{loginInfoMessages[infoCode]}</AuthNotice>
      )}

      {error && <AuthNotice kind="error">{error}</AuthNotice>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <AuthField
          id="login-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
        />

        <AuthField
          id="login-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          placeholder="Your password"
          action={
            <Link href="/forgot-password" className={`text-sm ${authLinkClass}`}>
              Forgot password?
            </Link>
          }
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className={authButtonClass}
        >
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-gray-600">
        New to SeoulGlow?{" "}
        <Link href="/register" className={authLinkClass}>
          Create an account
        </Link>
      </p>
    </div>
  );
}
