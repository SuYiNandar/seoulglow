import type { Validation } from "./storage/validation/types";

type Snapshot<T> = { data: T[]; isLoaded: boolean; error: string | null };

// Reading never repairs, clears, or rewrites saved data. Invalid entries are hidden
// from rendering, and writes are blocked to preserve the original data for recovery.
export function createBrowserStore<T>(
  key: string,
  label: string,
  validate: (value: unknown) => Validation<T>,
) {
  const serverSnapshot: Snapshot<T> = { data: [], isLoaded: false, error: null };
  let snapshot = serverSnapshot;
  let cachedRaw: string | null | undefined;
  let blocked = false;
  const listeners = new Set<() => void>();

  function getSnapshot(): Snapshot<T> {
    if (typeof window === "undefined") return serverSnapshot;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === cachedRaw) return snapshot;
      let result: Validation<T>;
      try {
        result = validate(raw === null ? [] : JSON.parse(raw));
      } catch {
        result = { data: [], invalid: true };
      }
      cachedRaw = raw;
      blocked = result.invalid;
      snapshot = {
        data: result.data,
        isLoaded: true,
        error: blocked
          ? `Some saved ${label} data is invalid. It has been left untouched. Changes are paused to avoid losing it.`
          : null,
      };
    } catch {
      cachedRaw = undefined;
      blocked = true;
      const error = `Cannot read saved ${label}. Allow browser storage and try again. No saved data was changed.`;
      if (snapshot.error !== error) snapshot = { ...snapshot, isLoaded: true, error };
    }
    return snapshot;
  }

  function emit() {
    listeners.forEach((listener) => listener());
  }

  function refresh() {
    cachedRaw = undefined;
    getSnapshot();
    emit();
  }

  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) refresh();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (listeners.size === 1) {
      window.addEventListener("storage", onStorage);
      window.addEventListener("focus", refresh);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener("focus", refresh);
      }
    };
  }

  async function update(change: (current: T[]) => T[]): Promise<boolean> {
    const write = () => {
      // Re-read inside the lock: a component's rendered data may already be stale.
      const current = getSnapshot();
      if (blocked) throw new Error(current.error ?? `Cannot update ${label}.`);
      const next = change(current.data);
      if (validate(next).invalid) throw new Error(`Invalid ${label} changes were not saved.`);
      window.localStorage.setItem(key, JSON.stringify(next));
      cachedRaw = undefined;
      getSnapshot();
      emit();
      return true;
    };

    try {
      // Serialize simultaneous writers across tabs where Web Locks are available.
      // The fallback still re-reads immediately before a synchronous write.
      if (typeof navigator !== "undefined" && navigator.locks) {
        return await navigator.locks.request(`seoulglow:${key}`, write);
      }
      return write();
    } catch (error) {
      snapshot = {
        ...snapshot,
        isLoaded: true,
        error: `Could not save ${label}. ${error instanceof Error ? error.message : "Please try again."}`,
      };
      emit();
      return false;
    }
  }

  return { getSnapshot, getServerSnapshot: () => serverSnapshot, subscribe, update, refresh };
}
