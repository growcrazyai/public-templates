import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Copy, Download } from "lucide-react";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

export function QualityPage() {
  const runs = useQuery({ queryKey: ["runs", "quality"], queryFn: api.runs });
  const issues = useQuery({
    queryKey: ["runs", "quality", "issues", runs.data?.data.map((run) => run.id)],
    enabled: runs.isSuccess,
    queryFn: async () => {
      const withIssues = runs.data!.data.filter((run) => run.rejectedCount > 0);
      const details = await Promise.all(withIssues.map((run) => api.run(run.id)));
      const grouped = new Map<string, { field: string; code: string; count: number }>();
      for (const { data } of details)
        for (const row of data.rejectedRows) {
          const key = `${row.field}:${row.code}`;
          const prior = grouped.get(key);
          grouped.set(key, { field: row.field, code: row.code, count: (prior?.count ?? 0) + 1 });
        }
      return [...grouped.values()].sort((a, b) => b.count - a.count);
    },
  });
  if (runs.isPending) return <Skeleton rows={6} label="Loading quality report" />;
  if (runs.isError) return <ErrorState retry={() => void runs.refetch()} />;
  const totals = runs.data.data.reduce(
    (result, run) => ({
      accepted: result.accepted + run.acceptedCount,
      rejected: result.rejected + run.rejectedCount,
      duplicates: result.duplicates + run.duplicateCount,
    }),
    { accepted: 0, rejected: 0, duplicates: 0 },
  );
  const mostRecentRejected = runs.data.data.find((run) => run.rejectedCount > 0);
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Quality</p>
          <h1>Exceptions with an accountable denominator.</h1>
        </div>
        <p>
          Counts reconcile to persisted import runs. Issues are grouped by canonical field and
          validation code.
        </p>
      </header>
      <section className="quality-counts" aria-label="Quality totals">
        <article>
          <CheckCircle2 aria-hidden="true" />
          <strong>{totals.accepted}</strong>
          <span>accepted</span>
        </article>
        <article>
          <AlertTriangle aria-hidden="true" />
          <strong>{totals.rejected}</strong>
          <span>rejected</span>
        </article>
        <article>
          <Copy aria-hidden="true" />
          <strong>{totals.duplicates}</strong>
          <span>duplicates</span>
        </article>
      </section>
      <section className="data-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Issue groups</p>
            <h2>Fields requiring attention</h2>
          </div>
          {mostRecentRejected && (
            <a
              className="button button-secondary"
              href={`/api/runs/${mostRecentRejected.id}/rejected.csv`}
            >
              <Download aria-hidden="true" /> Download latest rejects
            </a>
          )}
        </div>
        {issues.isPending ? (
          <Skeleton rows={3} />
        ) : issues.data?.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Field</th>
                  <th>Code</th>
                  <th>Rows</th>
                </tr>
              </thead>
              <tbody>
                {issues.data.map((issue) => (
                  <tr key={`${issue.field}-${issue.code}`}>
                    <td>
                      <code>{issue.field}</code>
                    </td>
                    <td>
                      <code>{issue.code}</code>
                    </td>
                    <td>{issue.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="quiet-success">No validation issues are present in the recorded runs.</p>
        )}
      </section>
    </div>
  );
}
