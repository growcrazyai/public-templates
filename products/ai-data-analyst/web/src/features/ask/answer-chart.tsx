import { useEffect, useMemo, useRef, useState } from "react";
import type { EChartsType } from "echarts/core";
import type { AskAnswer } from "../../lib/api/client";

export function AnswerChart({ answer }: { answer: AskAnswer }) {
  const root = useRef<HTMLDivElement>(null);
  const [tableVisible, setTableVisible] = useState(true);
  const option = useMemo(() => {
    const line = answer.chartType === "line";
    return {
      animationDuration: 180,
      color: "#126f5d",
      textStyle: { color: "#66706d", fontFamily: "Inter Variable, sans-serif" },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#17201e",
        borderColor: "#33423e",
        textStyle: { color: "#f4faf7" },
      },
      grid: { left: 54, right: 18, top: 28, bottom: 56 },
      xAxis: {
        type: "category",
        data: answer.data.map((point) => point.label),
        axisLabel: { color: "#66706d", hideOverlap: true },
        axisLine: { lineStyle: { color: "#aeb5ae" } },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#66706d" },
        splitLine: { lineStyle: { color: "#66706d22" } },
      },
      series: [
        {
          name: "Result",
          type: line ? "line" : "bar",
          smooth: line,
          showSymbol: !line,
          data: answer.data.map((point) => point.value),
        },
      ],
    } as const;
  }, [answer]);

  useEffect(() => {
    if (!root.current || navigator.userAgent.includes("jsdom")) return;
    let disposed = false;
    let chart: EChartsType | undefined;
    const resize = () => chart?.resize();
    void import("../../components/charts/echarts").then(({ echarts }) => {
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

  if (answer.chartType === "metric")
    return (
      <section className="answer-metric" aria-label="Computed result">
        <span>{answer.data[0]?.label}</span>
        <strong>{answer.data[0]?.value.toLocaleString("en", { maximumFractionDigits: 1 })}</strong>
        <small>source units</small>
      </section>
    );

  return (
    <section className="answer-visual" aria-labelledby="answer-chart-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Computed result</p>
          <h2 id="answer-chart-title">Chart and source table</h2>
        </div>
        <button className="text-button" onClick={() => setTableVisible((value) => !value)}>
          {tableVisible ? "Hide source table" : "Show source table"}
        </button>
      </div>
      <div
        ref={root}
        className="answer-chart-canvas"
        role="img"
        aria-label={`${answer.chartType} chart for ${answer.question}`}
      />
      {tableVisible && (
        <div className="table-scroll">
          <table aria-label="Answer data">
            <thead>
              <tr>
                <th>Group</th>
                <th>Value</th>
                <th>Coverage</th>
              </tr>
            </thead>
            <tbody>
              {answer.data.map((point) => (
                <tr key={point.label}>
                  <td>{point.label}</td>
                  <td>{point.value.toLocaleString()}</td>
                  <td>{point.note ?? "Complete"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
