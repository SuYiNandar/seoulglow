export default function ProductDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading product details">
      <span className="sr-only">Loading product details…</span>
      <div aria-hidden="true" className="mt-3 grid min-w-0 items-start gap-4 rounded-[28px] border border-[#EADBD5] bg-[#F2E8E3] p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-6">
        <div className="aspect-square max-h-[400px] w-full rounded-2xl border border-[#EADBD5] bg-[#FFFDFA] sm:aspect-auto sm:h-[380px] lg:h-[400px]" />
        <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-[#FFFCF8] p-5 sm:p-6">
          <div className="h-4 w-2/5 rounded bg-[#EFE2DC]" />
          <div className="mt-3 h-9 w-full rounded bg-[#EFE2DC]" />
          <div className="mt-2 h-9 w-2/3 rounded bg-[#EFE2DC]" />
          <div className="mt-3 h-5 w-1/3 rounded bg-[#EFE2DC]" />
          <div className="mt-3 h-9 w-24 rounded bg-[#E8D5DC]" />
          <div className="mt-3 space-y-2">
            <div className="h-4 w-full rounded bg-[#EFE2DC]" />
            <div className="h-4 w-4/5 rounded bg-[#EFE2DC]" />
          </div>
          <div className="mt-4 grid gap-3 border-t border-[#E8D8D0] pt-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:items-end">
            <div>
              <div className="mb-2 h-4 w-16 rounded bg-[#EFE2DC]" />
              <div className="h-11 w-32 rounded-xl bg-[#EFE2DC]" />
            </div>
            <div className="h-12 rounded-xl bg-[#E8D5DC]" />
          </div>
          <div className="mt-3 h-11 rounded-xl border border-[#E8D5DC]" />
          <div className="mt-4 h-11 border-t border-[#E8D8D0]" />
        </div>
      </div>
    </div>
  );
}
