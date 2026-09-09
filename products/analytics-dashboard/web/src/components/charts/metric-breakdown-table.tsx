import type { MetricAggregate } from "../../lib/api/client";

const channels = ["direct", "organic", "paid", "partner"];
const labels = { sessions: "Sessions", signups: "Signups", orders: "Orders", revenue: "Revenue" };

export function MetricBreakdownTable({ metrics }: { metrics: MetricAggregate[] }) {
  return (
    <div className="table-scroll">
      <table aria-label="Metric channel breakdown">
        <thead>
          <tr><th>Metric</th>{channels.map((channel) => <th key={channel}>{channel}</th>)}<th>Total</th></tr>
        </thead>
        <tbody>
          {metrics.map((metric) => {
            const values = new Map(metric.breakdown.map((point) => [point.dimension, point.value]));
            return (
              <tr key={metric.metric}>
                <th scope="row">{labels[metric.metric]}</th>
                {channels.map((channel) => <td key={channel}>{(values.get(channel) ?? 0).toLocaleString("en-US")}</td>)}
                <td><strong>{metric.total.toLocaleString("en-US")}</strong></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
