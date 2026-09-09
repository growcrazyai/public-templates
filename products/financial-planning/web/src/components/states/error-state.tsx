import { CircleAlert } from "lucide-react";

export function ErrorState({
  retry,
  title = "Data is temporarily unavailable",
}: {
  retry?: () => void;
  title?: string;
}) {
  return (
    <section className="state-panel error-panel" role="alert">
      <CircleAlert aria-hidden="true" />
      <h2>{title}</h2>
      <p>The current filters are preserved. Retry when the service is reachable.</p>
      {retry && (
        <button className="button" onClick={retry}>
          Retry query
        </button>
      )}
    </section>
  );
}
