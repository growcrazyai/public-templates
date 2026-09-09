import { useMemo } from "react";
import type { BreakdownPoint } from "../../lib/api/client";

export function Breakdown({ points }: { points: BreakdownPoint[] }) {
  const maximum = useMemo(() => Math.max(1, ...points.map((point) => point.eventCount)), [points]);
  return (
    <section className="breakdown" aria-labelledby="breakdown-title">
      <p className="eyebrow">Composition</p>
      <h2 id="breakdown-title">Events by category</h2>
      <ul>
        {points.map((point) => (
          <li key={point.category}>
            <span className="bar-label">
              <span>{point.category}</span>
              <strong>{point.eventCount}</strong>
            </span>
            <span className="bar-track">
              <span style={{ width: `${(point.eventCount / maximum) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
      <p className="chart-note">
        <span /> Event count; zero-value categories remain visible.
      </p>
    </section>
  );
}
