export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading admin content</span>
      <div className="animate-pulse space-y-6">
        <div>
          <div className="h-3 w-28 rounded-full bg-[#E7DAD4]" />
          <div className="mt-3 h-10 w-72 max-w-full rounded-xl bg-[#E7DAD4]" />
          <div className="mt-3 h-4 w-full max-w-xl rounded-full bg-[#EDE2DD]" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-[#E9DDD7] bg-[#FFFDFB] p-5"
            >
              <div className="h-3 w-24 rounded-full bg-[#EDE2DD]" />
              <div className="mt-4 h-9 w-32 rounded-xl bg-[#E7DAD4]" />
              <div className="mt-3 h-4 w-full rounded-full bg-[#F0E6E1]" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-[#E9DDD7] bg-[#FFFDFB] p-5">
          <div className="h-5 w-40 rounded-lg bg-[#E7DAD4]" />
          <div className="mt-6 space-y-4">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="h-12 rounded-xl bg-[#F3EAE6]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
