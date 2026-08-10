export function StarRating({ rating }: { rating: number }) {
  const rounded = Math.round(rating);
  const filled = Math.max(0, Math.min(5, rounded));
  return (
    <span className="text-sm tracking-tight text-amber-500" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(filled)}
      {'☆'.repeat(5 - filled)}
    </span>
  );
}