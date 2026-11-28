"use client";

import { useSyncExternalStore } from "react";
import { createBrowserStore } from "../browser-store";

export function useStoredData<T>(store: ReturnType<typeof createBrowserStore<T>>) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}
