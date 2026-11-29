"use client";

import { announceAuthChange } from "@/lib/auth/auth-change";
import { useRouter } from "next/navigation";
import { useState } from "react";

type LogoutButtonProps = {
  className?: string;
  label?: string;
};

export default function LogoutButton({
  className,
  label = "Sign out",
}: LogoutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setError("");
    setIsPending(true);

    announceAuthChange(true);
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error("Sign-out request failed.");
      }

      router.replace("/login?message=signed-out");
      router.refresh();
    } catch {
      setError("Could not sign out. Try again.");
      setIsPending(false);
    } finally {
      announceAuthChange(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={isPending}
        className={className}
      >
        {isPending ? "Signing out..." : label}
      </button>
      {error && (
        <span role="alert" className="sr-only">
          {error}
        </span>
      )}
    </>
  );
}
