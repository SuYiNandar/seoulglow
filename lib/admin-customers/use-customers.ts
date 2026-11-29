"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AUTH_CHANGE_EVENT, AUTH_CHANGE_KEY } from "@/lib/auth/auth-change";
import type { RegisteredCustomer } from "./types";

type DirectoryState = { customers: RegisteredCustomer[]; loading: boolean; error: string | null };
const initial: DirectoryState = { customers: [], loading: true, error: null };
function isCustomer(value: unknown): value is RegisteredCustomer {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return ["id", "name", "email", "joinedAt"].every(key => typeof row[key] === "string") &&
    Number.isFinite(Date.parse(row.joinedAt as string)) && (row.source === "database" || row.source === "demo");
}

export function useCustomers() {
  const [state, setState] = useState<DirectoryState>(initial);
  const [revision, setRevision] = useState(0);
  const authPending = useRef(false);
  const reload = useCallback(() => {
    setState(initial);
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    void (async () => {
      if (authPending.current) return;
      try {
        const response = await fetch("/api/admin/customers", {
          credentials: "same-origin", cache: "no-store", signal: controller.signal,
        });
        const body = await response.json();
        if (!response.ok || body.ok !== true || !Array.isArray(body.customers) || !body.customers.every(isCustomer)) {
          throw new Error("Customer request failed");
        }
        if (!cancelled) setState({ customers: body.customers, loading: false, error: null });
      } catch {
        if (!cancelled) setState({ customers: [], loading: false, error: "Could not load customer profiles. Try again." });
      }
    })();
    const clearForAuth = (pending: boolean) => {
      authPending.current = pending;
      cancelled = true;
      controller.abort();
      setState(initial); // Never retain customer PII after an auth transition.
      if (!pending) reload();
    };
    const onAuth = (event: Event) => clearForAuth((event as CustomEvent<{ pending: boolean }>).detail.pending);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_CHANGE_KEY || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue);
        if (typeof value.pending === "boolean") clearForAuth(value.pending);
      } catch { /* Ignore malformed notifications. */ }
    };
    window.addEventListener("focus", reload);
    window.addEventListener(AUTH_CHANGE_EVENT, onAuth);
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      controller.abort();
      window.removeEventListener("focus", reload);
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuth);
      window.removeEventListener("storage", onStorage);
    };
  }, [revision, reload]);

  return { ...state, reload };
}
