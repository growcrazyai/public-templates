import { useEffect, useMemo, useRef, useState } from "react";
import type { EChartsType } from "echarts/core";
import type { Forecast } from "../../lib/api/client";

export function buildForecastOption(forecast: Forecast) {
  return {
    animationDuration: 180,
    color: ["#2f927d", "#e18c3e"] as string[],
    textStyle: { color: "#7b8985", fontFamily: "Inter Variable, sans-serif" },
    tooltip: { trigger: "axis", backgroundColor: "#17201e", borderColor: "#33423e", textStyle: { color: "#f4faf7" } },
    legend: { data: ["Actual", "Projection"], textStyle: { color: "#7b8985" } },
    grid: { left: 62, right: 20, top: 48, bottom: 34 },
    xAxis: { type: "category", data: forecast.points.map((point) => point.month), axisLabel: { color: "#7b8985" }, axisLine: { lineStyle: { color: "#65736f" } } },
    yAxis: { type: "value", axisLabel: { color: "#7b8985" }, splitLine: { lineStyle: { color: "#7b898533" } } },
    series: [
      { name: "Actual", type: "line", smooth: true, showSymbol: true, data: forecast.points.map((point) => point.actual) },
      { name: "Projection", type: "line", smooth: true, lineStyle: { type: "dashed" }, data: forecast.points.map((point) => point.projection) },
    ],
  } as const;
}

export function ForecastSeries({ forecast }: { forecast: Forecast }) {
  const root = useRef<HTMLDivElement>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const option = useMemo(() => buildForecastOption(forecast), [forecast]);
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
    return () => { disposed = true; window.removeEventListener("resize", resize); chart?.dispose(); };
  }, [option]);
  return (
    <section className="forecast-series">
      <div ref={root} className="forecast-canvas" role="img" aria-label="Actual and projected monthly net cash" />
      <button className="text-button" onClick={() => setTableVisible((visible) => !visible)}>
        {tableVisible ? "Hide forecast data" : "Show forecast data"}
      </button>
      {tableVisible && <div className="table-scroll"><table aria-label="Forecast values"><thead><tr><th>Month</th><th>Actual</th><th>Projection</th><th>Status</th></tr></thead><tbody>{forecast.points.map((point) => <tr key={point.month}><td>{point.month}</td><td>{point.actual?.toLocaleString("en-US") ?? "—"}</td><td>{point.projection?.toLocaleString("en-US") ?? "—"}</td><td>{point.status}</td></tr>)}</tbody></table></div>}
    </section>
  );
}
