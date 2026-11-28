"use client";

import { useEffect, useState } from "react";

export type SessionUser = {
  displayName: string | null;
  role: "admin" | "customer" | null;
};

type SessionResponse = {
  user: SessionUser | null;
};

export function useSessionUser() {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSession() {
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        if (!response.ok) {
          setUser(null);
          return;
        }

        const data = (await response.json()) as SessionResponse;
        setUser(data.user ?? null);
      } catch {
        if (!controller.signal.aborted) {
          setUser(null);
        }
      }
    }

    loadSession();

    return () => controller.abort();
  }, []);

  return user;
}
