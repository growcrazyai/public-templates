import type { RunDetail } from "../../lib/api/client";

const date = new Intl.DateTimeFormat("en", {
  timeStyle: "medium",
  dateStyle: "medium",
  timeZone: "UTC",
});

export function RunTimeline({ run }: { run: RunDetail }) {
  return (
    <section className="run-section" aria-labelledby="timeline-heading">
      <p className="eyebrow">RunTimeline</p>
      <h2 id="timeline-heading">Execution record</h2>
      <ol className="timeline">
        <li>
          <span />
          <div>
            <strong>Run created</strong>
            <time dateTime={run.startedAt}>{date.format(new Date(run.startedAt))} UTC</time>
          </div>
        </li>
        {run.stages
          .filter((stage) => stage.at)
          .map((stage) => (
            <li key={stage.name}>
              <span />
              <div>
                <strong>{stage.name}</strong>
                <time dateTime={stage.at ?? undefined}>{date.format(new Date(stage.at!))} UTC</time>
              </div>
            </li>
          ))}
        {run.completedAt && (
          <li>
            <span />
            <div>
              <strong>Run closed</strong>
              <time dateTime={run.completedAt}>{date.format(new Date(run.completedAt))} UTC</time>
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}
