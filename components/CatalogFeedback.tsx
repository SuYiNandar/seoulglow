type Props = { loading: boolean; error: string | null; onRetry: () => void };

export default function CatalogFeedback({ loading, error, onRetry }: Props) {
  if (!loading && !error) return null;
  return (
    <div role={error ? "alert" : "status"} className="my-6 rounded-2xl border border-[#EADBD5] bg-[#F5EBE8] p-6 text-center text-[#704A58]">
      <p>{loading ? "Loading the live collection…" : error}</p>
      {!loading && error && <button type="button" onClick={onRetry} className="mt-4 min-h-11 rounded-full bg-[#A94D6B] px-6 py-3 text-white hover:bg-[#943E59]">Try again</button>}
    </div>
  );
}
