import { useQuery } from "@tanstack/react-query";
import { Calculator, TrendingUp } from "lucide-react";
import { ForecastSeries } from "../../components/charts/forecast-series";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

export function ForecastPage() {
  const forecast = useQuery({ queryKey: ["forecast"], queryFn: api.forecast });
  if (forecast.isPending) return <Skeleton rows={7} label="Computing forecast" />;
  if (forecast.isError) return <ErrorState retry={() => void forecast.refetch()} />;
  const result = forecast.data.data;
  const projected = result.points.filter((point) => point.status === "projected");
  return <div className="page-stack forecast-page">
    <header className="forecast-hero"><div><p className="eyebrow">Forecast</p><h1>Cash outlook</h1><p>Nine posted months establish the record. Three future months carry the projection.</p></div><div className="forecast-method"><Calculator aria-hidden="true" /><span>Method</span><strong>{result.method}</strong><small>Net cash · USD · no growth assumption</small></div></header>
    <section className="forecast-kpis"><div><span>Projected months</span><strong>{projected.length}</strong></div><div><span>Monthly projection</span><strong>{projected[0]?.projection?.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }) ?? "—"}</strong></div><div><TrendingUp aria-hidden="true" /><p>Projection repeats the arithmetic mean of the latest three posted monthly net totals.</p></div></section>
    <section className="data-panel"><div className="panel-heading"><div><p className="eyebrow">12-month view</p><h2>Actuals into projection</h2></div><p className="chart-note">Solid = posted · dashed = projected</p></div><ForecastSeries forecast={result} /></section>
  </div>;
}
