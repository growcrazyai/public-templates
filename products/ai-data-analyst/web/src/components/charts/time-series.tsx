import { useEffect, useMemo, useRef, useState } from "react";
import type { EChartsType } from "echarts/core";
import type { TimeseriesPoint } from "../../lib/api/client";
import { ChartSummaryTable } from "./chart-summary-table";

export function buildTimeSeriesOption(points: TimeseriesPoint[]) {
  return {
    animationDuration: 180,
    color: "#2f927d",
    textStyle: { color: "#7b8985", fontFamily: "Inter Variable, sans-serif" },
    tooltip: {
      trigger: "axis",
      backgroundColor: "#17201e",
      borderColor: "#33423e",
      textStyle: { color: "#f4faf7" },
    },
    legend: { data: ["Events"], textStyle: { color: "#7b8985" } },
    grid: { left: 44, right: 18, top: 42, bottom: 34 },
    xAxis: {
      type: "category",
      data: points.map((point) => point.bucket.slice(5, 10)),
      axisLabel: { color: "#7b8985" },
      axisLine: { lineStyle: { color: "#65736f" } },
    },
    yAxis: {
      type: "value",
      minInterval: 1,
      axisLabel: { color: "#7b8985" },
      splitLine: { lineStyle: { color: "#7b898533" } },
    },
    series: [
      {
        name: "Events",
        type: "line",
        smooth: true,
        showSymbol: false,
        data: points.map((point) => point.eventCount),
      },
    ],
  } as const;
}

export function TimeSeries({ points }: { points: TimeseriesPoint[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const option = useMemo(() => buildTimeSeriesOption(points), [points]);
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
      root.current.dataset.ready = "true";
    });
    return () => {
      disposed = true;
      window.removeEventListener("resize", resize);
      chart?.dispose();
    };
  }, [option]);
  return (
    <section className="chart-panel" aria-labelledby="volume-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">90-day signal</p>
          <h2 id="volume-title">Event volume</h2>
        </div>
        <button className="text-button" onClick={() => setTableVisible((value) => !value)}>
          {tableVisible ? "Hide chart data" : "Show chart data"}
        </button>
      </div>
      <div
        ref={root}
        className="chart-canvas"
        role="img"
        aria-label="Line chart of event volume by day"
      />
      <p className="chart-note">
        <span /> Events · UTC buckets · <strong>Partial period</strong> marked in the table
      </p>
      {tableVisible && <ChartSummaryTable points={points} />}
    </section>
  );
}
