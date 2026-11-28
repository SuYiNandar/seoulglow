export default function RatingStars({ rating }: { rating: number }) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <span
      className="whitespace-nowrap text-sm tracking-[0.08em] text-[#B98135]"
      aria-label={`${rating} out of 5 stars`}
    >
      <span aria-hidden="true">
        {"★".repeat(rounded)}
        <span className="text-[#D6CCC8]">{"☆".repeat(5 - rounded)}</span>
      </span>
    </span>
  );
}
