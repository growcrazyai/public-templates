import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Clock3 } from "lucide-react";
import { MetricSeries } from "../../components/charts/metric-series";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api, type MetricName } from "../../lib/api/client";

const labels = { sessions: "Sessions", signups: "Signups", orders: "Orders", revenue: "Revenue" };

export function MetricPage({ metric }: { metric: MetricName }) {
  const search = "?start=2026-07-31T00%3A00%3A00Z&end=2026-08-29T23%3A59%3A59Z&compare=previous_period";
  const result = useQuery({ queryKey: ["metrics", metric, "drilldown"], queryFn: () => api.metric(metric, search) });
  if (result.isPending) return <Skeleton rows={7} label={`Loading ${labels[metric]}`} />;
  if (result.isError) return <ErrorState retry={() => void result.refetch()} />;
  const aggregate = result.data.data;
  const formatter = new Intl.NumberFormat("en-US", {
    style: metric === "revenue" ? "currency" : "decimal",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const positive = (aggregate.deltaPercentage ?? 0) >= 0;
  return (
    <div className="page-stack metric-detail">
      <a className="back-link" href="/dashboards"><ArrowLeft aria-hidden="true" /> All dashboards</a>
      <header className="metric-detail-hero">
        <div><p className="eyebrow">Metric drill-down</p><h1>{labels[metric]}</h1><p>Daily source values, channel contribution, and a like-for-like prior period.</p></div>
        <div className="metric-hero-value"><span>Current total</span><strong>{formatter.format(aggregate.total)}</strong><small className={positive ? "delta-positive" : "delta-negative"}>{positive ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}{aggregate.deltaPercentage === null ? "No baseline" : `${Math.abs(aggregate.deltaPercentage).toFixed(1)}%`}</small></div>
      </header>
      <div className="metric-period"><Clock3 aria-hidden="true" /><span>{aggregate.period.start?.slice(0, 10)} → {aggregate.period.end?.slice(0, 10)}</span><span>Compared with {aggregate.period.comparisonStart?.slice(0, 10)} → {aggregate.period.comparisonEnd?.slice(0, 10)} · UTC</span></div>
      <section className="metric-detail-grid">
        <div className="data-panel"><div className="panel-heading"><div><p className="eyebrow">Daily movement</p><h2>{labels[metric]} over time</h2></div></div><MetricSeries metric={aggregate} expanded /></div>
        <aside className="metric-channel-list"><p className="eyebrow">Channel contribution</p><h2>Where it came from</h2><ol>{aggregate.breakdown.map((point) => <li key={point.dimension}><span>{point.dimension}</span><strong>{formatter.format(point.value)}</strong><i style={{ width: `${aggregate.total ? (point.value / aggregate.total) * 100 : 0}%` }} /></li>)}</ol></aside>
      </section>
    </div>
  );
}
