import { useQueries, useQuery } from "@tanstack/react-query";
import { Activity, Clock3, Gauge, Sigma } from "lucide-react";
import { Breakdown } from "../../components/charts/breakdown";
import { TimeSeries } from "../../components/charts/time-series";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";
import { KpiCard } from "./kpi-card";

const number = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function OverviewPage() {
  const [summary, timeseries, breakdown] = useQueries({
    queries: [
      { queryKey: ["aggregates", "summary"], queryFn: () => api.summary() },
      { queryKey: ["aggregates", "timeseries"], queryFn: () => api.timeseries() },
      { queryKey: ["aggregates", "breakdown"], queryFn: () => api.breakdown() },
    ],
  });
  const runs = useQuery({ queryKey: ["runs", "recent"], queryFn: api.runs, staleTime: 10_000 });
  if (summary.isPending || timeseries.isPending || breakdown.isPending)
    return <Skeleton rows={7} label="Loading overview" />;
  if (summary.isError || timeseries.isError || breakdown.isError)
    return (
      <ErrorState
        retry={() =>
          void Promise.all([summary.refetch(), timeseries.refetch(), breakdown.refetch()])
        }
      />
    );
  const total = summary.data.data;
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Measured work, without the theatre.</h1>
        </div>
        <p className="freshness">
          <Clock3 aria-hidden="true" /> Fresh through{" "}
          {total.freshnessAt ? date.format(new Date(total.freshnessAt)) : "no source period"} UTC{" "}
          {summary.isFetching && <span>· Refreshing</span>}
        </p>
      </header>
      <section className="kpi-grid" aria-label="Key indicators">
        <KpiCard
          label="Accepted events"
          value={number.format(total.eventCount)}
          detail="current filter context"
          icon={<Activity aria-hidden="true" />}
        />
        <KpiCard
          label="Measured value"
          value={`${number.format(total.totalValue)} units`}
          detail="explicit source unit"
          icon={<Sigma aria-hidden="true" />}
        />
        <KpiCard
          label="Average value"
          value={`${number.format(total.averageValue)} units`}
          detail="per accepted event"
          icon={<Gauge aria-hidden="true" />}
        />
        <KpiCard
          label="Visible periods"
          value={number.format(timeseries.data.data.length)}
          detail="UTC day buckets"
          icon={<Clock3 aria-hidden="true" />}
        />
      </section>
      <div className="chart-grid">
        <TimeSeries points={timeseries.data.data} />
        <Breakdown points={breakdown.data.data} />
      </div>
      <section className="data-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Pipeline</p>
            <h2>Recent import runs</h2>
          </div>
          <a className="text-link" href="/runs">
            View all runs
          </a>
        </div>
        {runs.isPending ? (
          <Skeleton />
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>File</th>
                  <th>Status</th>
                  <th>Accepted</th>
                  <th>Started</th>
                </tr>
              </thead>
              <tbody>
                {runs.data?.data.map((run) => (
                  <tr key={run.id}>
                    <td>
                      <a href={`/runs/${run.id}`}>{run.fileName}</a>
                    </td>
                    <td>
                      <span className={`status status-${run.status}`}>{run.status}</span>
                    </td>
                    <td>{run.acceptedCount} events</td>
                    <td>{date.format(new Date(run.startedAt))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
