import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, CalendarRange, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { MetricBreakdownTable } from "../../components/charts/metric-breakdown-table";
import { MetricSeries } from "../../components/charts/metric-series";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { ApiError, api, type Dashboard, type MetricAggregate } from "../../lib/api/client";

const labels = { sessions: "Sessions", signups: "Signups", orders: "Orders", revenue: "Revenue" };

function queryFor(dashboard: Dashboard, compare = dashboard.compare) {
  const search = new URLSearchParams({ start: dashboard.start, end: dashboard.end, compare });
  if (dashboard.channel) search.set("channel", dashboard.channel);
  if (dashboard.region) search.set("region", dashboard.region);
  return `?${search}`;
}

function MetricPanel({ metric }: { metric: MetricAggregate }) {
  const delta = metric.deltaPercentage;
  const positive = delta !== null && delta >= 0;
  const formatter = new Intl.NumberFormat("en-US", {
    style: metric.metric === "revenue" ? "currency" : "decimal",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  return (
    <article className="dashboard-metric">
      <div className="metric-heading">
        <div><p>{labels[metric.metric]}</p><strong>{formatter.format(metric.total)}</strong></div>
        <span className={positive ? "delta delta-positive" : "delta delta-negative"}>
          {positive ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
          {delta === null ? "No baseline" : `${Math.abs(delta).toFixed(1)}% vs previous period`}
        </span>
      </div>
      <MetricSeries metric={metric} />
      <a className="metric-drill-link" href={`/metrics/${metric.metric}`}>Inspect {labels[metric.metric].toLowerCase()}</a>
    </article>
  );
}

function SavedViewEditor({ dashboard }: { dashboard: Dashboard }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(dashboard.name);
  const mutation = useMutation({
    mutationFn: () => api.updateDashboard(dashboard.id, { ...dashboard, name, expectedVersion: dashboard.version }),
    onSuccess: (result) => queryClient.setQueryData(["dashboards", dashboard.id], result),
  });
  const conflict = mutation.error instanceof ApiError && mutation.error.code === "concurrent_edit";
  return (
    <form className="saved-view-editor" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
      <label>Saved view name<input value={name} onChange={(event) => setName(event.target.value)} /></label>
      <button className="button button-small" disabled={mutation.isPending}>
        <Save aria-hidden="true" /> {mutation.isPending ? "Saving…" : "Save view"}
      </button>
      {mutation.isSuccess && <span className="save-note" role="status">Saved as version {mutation.data.data.version}</span>}
      {conflict && <p className="conflict-note" role="alert">This view changed in another session. Reload before saving your edits.</p>}
    </form>
  );
}

export function DashboardPage({ dashboardId }: { dashboardId: string }) {
  const dashboard = useQuery({ queryKey: ["dashboards", dashboardId], queryFn: () => api.dashboard(dashboardId) });
  const [comparison, setComparison] = useState<"none" | "previous_period">("previous_period");
  const view = dashboard.data?.data;
  useEffect(() => {
    if (view) setComparison(view.compare);
  }, [view?.compare, view?.id]);
  const metricQueries = useQueries({
    queries: (view?.layout ?? []).map((metric) => ({
      queryKey: ["metrics", metric, view?.id, comparison],
      queryFn: () => api.metric(metric, queryFor(view!, comparison)),
      enabled: Boolean(view),
    })),
  });
  if (dashboard.isPending) return <Skeleton rows={8} label="Loading saved dashboard" />;
  if (dashboard.isError || !view) return <ErrorState retry={() => void dashboard.refetch()} />;
  if (metricQueries.some((query) => query.isPending)) return <Skeleton rows={8} label="Computing dashboard" />;
  if (metricQueries.some((query) => query.isError)) return <ErrorState retry={() => void Promise.all(metricQueries.map((query) => query.refetch()))} />;
  const metrics = metricQueries.map((query) => query.data!.data);
  return (
    <div className="page-stack dashboard-detail">
      <header className="dashboard-hero">
        <div>
          <p className="eyebrow">Saved dashboard · v{view.version}</p>
          <h1>{view.name}</h1>
          <p>{view.description}</p>
        </div>
        <div className="dashboard-control">
          <label htmlFor="comparison">Comparison period</label>
          <select id="comparison" value={comparison} onChange={(event) => setComparison(event.target.value as "none" | "previous_period")}>
            <option value="previous_period">This vs previous period</option>
            <option value="none">Current period only</option>
          </select>
        </div>
      </header>
      <div className="saved-filter-line">
        <CalendarRange aria-hidden="true" />
        <span>Saved filter · {view.channel ?? "every channel"} · {view.region ?? "every region"}</span>
        <span>{view.start.slice(0, 10)} → {view.end.slice(0, 10)} · UTC</span>
      </div>
      <section className="dashboard-metric-grid" aria-label="Dashboard metrics">
        {metrics.map((metric) => <MetricPanel key={metric.metric} metric={metric} />)}
      </section>
      <section className="data-panel dashboard-breakdown">
        <div className="panel-heading"><div><p className="eyebrow">Channel mix</p><h2>One ledger behind all four charts</h2></div><p>Values reconcile to each KPI total.</p></div>
        <MetricBreakdownTable metrics={metrics} />
      </section>
      <SavedViewEditor dashboard={view} />
    </div>
  );
}
