import type { TimeseriesPoint } from "../../lib/api/client";

const dateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function ChartSummaryTable({ points }: { points: TimeseriesPoint[] }) {
  return (
    <div className="table-scroll">
      <table aria-label="Event volume by day">
        <thead>
          <tr>
            <th>Period</th>
            <th>Events</th>
            <th>Coverage</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.bucket}>
              <td>{dateFormat.format(new Date(point.bucket))}</td>
              <td>{point.eventCount}</td>
              <td>{point.partial ? "Partial period" : "Complete period"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
