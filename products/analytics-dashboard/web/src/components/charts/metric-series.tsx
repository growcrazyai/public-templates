import { useEffect, useMemo, useRef, useState } from "react";
import type { EChartsType } from "echarts/core";
import type { MetricAggregate } from "../../lib/api/client";

const labels = { sessions: "Sessions", signups: "Signups", orders: "Orders", revenue: "Revenue" };

export function buildMetricSeriesOption(metric: MetricAggregate) {
  return {
    animationDuration: 180,
    color: metric.metric === "revenue" ? "#e18c3e" : "#2f927d",
    textStyle: { color: "#7b8985", fontFamily: "Inter Variable, sans-serif" },
    tooltip: {
      trigger: "axis",
      backgroundColor: "#17201e",
      borderColor: "#33423e",
      textStyle: { color: "#f4faf7" },
    },
    grid: { left: 44, right: 14, top: 18, bottom: 30 },
    xAxis: {
      type: "category",
      data: metric.points.map((point) => point.bucket.slice(5)),
      axisLabel: { color: "#7b8985", hideOverlap: true },
      axisLine: { lineStyle: { color: "#65736f" } },
    },
    yAxis: {
      type: "value",
      axisLabel: { color: "#7b8985" },
      splitLine: { lineStyle: { color: "#7b898533" } },
    },
    series: [
      {
        name: labels[metric.metric],
        type: "line",
        smooth: true,
        showSymbol: false,
        areaStyle: { opacity: 0.08 },
        data: metric.points.map((point) => point.value),
      },
    ],
  } as const;
}

export function MetricSeries({ metric, expanded = false }: { metric: MetricAggregate; expanded?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const option = useMemo(() => buildMetricSeriesOption(metric), [metric]);
  const title = labels[metric.metric];
  useEffect(() => {
    if (!root.current || navigator.userAgent.includes("jsdom")) return;
    let disposed = false;
    let chart: EChartsType | undefined;
    const resize = () => chart?.resize();
    void import("./echarts").then(({ echarts }) => {
      if (disposed || !root.current) return;
      chart = echarts.init(root.current, undefined, { renderer: "canvas" });
      chart.setOption(option);
      window.addEventListener("resize", resize);
    });
    return () => {
      disposed = true;
      window.removeEventListener("resize", resize);
      chart?.dispose();
    };
  }, [option]);
  return (
    <section className={`metric-chart${expanded ? " metric-chart-expanded" : ""}`}>
      <div ref={root} className="metric-chart-canvas" role="img" aria-label={`${title} daily trend`} />
      <button className="text-button" onClick={() => setTableVisible((visible) => !visible)}>
        {tableVisible ? "Hide daily values" : "Show daily values"}
      </button>
      {tableVisible && (
        <div className="table-scroll metric-values">
          <table aria-label={`${title} by day`}>
            <thead><tr><th>UTC day</th><th>Value</th><th>Period</th></tr></thead>
            <tbody>
              {metric.points.map((point) => (
                <tr key={point.bucket}>
                  <td>{point.bucket}</td>
                  <td>{point.value.toLocaleString("en-US")}</td>
                  <td>{point.partial ? "Partial" : "Complete"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
