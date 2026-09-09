import { RotateCcw } from "lucide-react";

export function RetryRunButton({ pending, onRetry }: { pending: boolean; onRetry: () => void }) {
  return (
    <button className="button" disabled={pending} onClick={onRetry}>
      <RotateCcw aria-hidden="true" />
      {pending ? "Retrying…" : "Retry import"}
    </button>
  );
}
