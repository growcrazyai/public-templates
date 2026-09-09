export function Skeleton({ rows = 4, label = "Loading data" }: { rows?: number; label?: string }) {
  return (
    <div className="skeleton-stack" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}
