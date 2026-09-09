import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { RejectedRowTable } from "./rejected-row-table";
import { RunStatusBadge } from "./run-status-badge";
import { RunTimeline } from "./run-timeline";
import { RetryRunButton } from "./retry-run-button";
import { StageProgress } from "./stage-progress";

export function RunDetailPage({ runId }: { runId: string }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["runs", runId],
    queryFn: () => api.run(runId),
    refetchInterval: (state) =>
      ["queued", "processing", "retrying"].includes(state.state.data?.data.status ?? "")
        ? 2_000
        : false,
  });
  const retry = useMutation({
    mutationFn: () => api.retryRun(runId),
    onSuccess: (result) => queryClient.setQueryData(["runs", runId], result),
  });
  if (query.isPending) return <Skeleton rows={6} label="Loading run detail" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
  const run = query.data.data;
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <a className="back-link" href="/runs">
            ← All runs
          </a>
          <p className="eyebrow">Import run</p>
          <h1>{run.fileName}</h1>
          <RunStatusBadge status={run.status} />
        </div>
        {["failed", "partially-succeeded"].includes(run.status) && (
          <RetryRunButton pending={retry.isPending} onRetry={() => retry.mutate()} />
        )}
      </header>
      <section className="run-counts" aria-label="Run counts">
        <article>
          <strong>{run.totalCount}</strong>
          <span>source rows</span>
        </article>
        <article>
          <strong>{run.acceptedCount}</strong>
          <span>accepted</span>
        </article>
        <article>
          <strong>{run.rejectedCount}</strong>
          <span>rejected</span>
        </article>
        <article>
          <strong>{run.duplicateCount}</strong>
          <span>duplicates</span>
        </article>
      </section>
      <div className="run-grid">
        <StageProgress stages={run.stages} />
        <RunTimeline run={run} />
      </div>
      <RejectedRowTable run={run} />
    </div>
  );
}
