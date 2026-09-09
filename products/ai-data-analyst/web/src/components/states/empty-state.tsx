import { CircleOff } from "lucide-react";

export function EmptyState({ filtered = false }: { filtered?: boolean }) {
  return (
    <section className="state-panel" aria-labelledby="empty-title">
      <CircleOff aria-hidden="true" />
      <h2 id="empty-title">
        {filtered ? "No events match these filters" : "No source events yet"}
      </h2>
      <p>
        {filtered
          ? "Clear one filter or widen the date range."
          : "Import a CSV to establish the first measured period."}
      </p>
    </section>
  );
}
