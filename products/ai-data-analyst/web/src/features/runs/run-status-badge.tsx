import type { RunRecord } from "../../lib/api/client";

const labels: Record<RunRecord["status"], string> = {
  queued: "Queued",
  processing: "Processing",
  succeeded: "Succeeded",
  "partially-succeeded": "Partially succeeded",
  failed: "Failed",
  retrying: "Retrying",
};

export function RunStatusBadge({ status }: { status: RunRecord["status"] }) {
  return (
    <span className={`status status-${status}`}>
      <span aria-hidden="true" />
      {labels[status]}
    </span>
  );
}
