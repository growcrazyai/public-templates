import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Upload } from "lucide-react";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { RunStatusBadge } from "./run-status-badge";

const date = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function RunsPage() {
  const query = useQuery({ queryKey: ["runs"], queryFn: api.runs });
  if (query.isPending) return <Skeleton rows={7} label="Loading import runs" />;
  if (query.isError) return <ErrorState retry={() => void query.refetch()} />;
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Runs</p>
          <h1>Every import, from receipt to result.</h1>
        </div>
        <a className="button" href="/imports/new">
          <Upload aria-hidden="true" /> New import
        </a>
      </header>
      <section className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Source file</th>
                <th>Status</th>
                <th>Accepted</th>
                <th>Rejected</th>
                <th>Started</th>
                <th>
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {query.data.data.map((run) => (
                <tr key={run.id}>
                  <td>
                    <a href={`/runs/${run.id}`}>{run.fileName}</a>
                  </td>
                  <td>
                    <RunStatusBadge status={run.status} />
                  </td>
                  <td>{run.acceptedCount}</td>
                  <td>{run.rejectedCount}</td>
                  <td>{date.format(new Date(run.startedAt))} UTC</td>
                  <td>
                    <a
                      className="icon-button"
                      href={`/runs/${run.id}`}
                      aria-label={`Open ${run.fileName}`}
                    >
                      <ArrowRight aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
