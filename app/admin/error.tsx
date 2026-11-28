"use client";

import Link from "next/link";
import { useEffect } from "react";
import {
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/AdminUi";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="rounded-2xl border border-[#E5C9C4] bg-[#FFF9F7] px-6 py-10 text-center"
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A66076]">
        Demo workspace
      </p>
      <h1 className="mt-3 font-serif text-3xl font-semibold text-[#332A2E]">
        This admin view could not load.
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#7B6C67]">
        Try the section again. If the problem continues, return to the demo
        overview and reload the page.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className={adminPrimaryButtonClass}
        >
          Try again
        </button>
        <Link href="/admin" className={adminSecondaryButtonClass}>
          Back to overview
        </Link>
      </div>
    </div>
  );
}
