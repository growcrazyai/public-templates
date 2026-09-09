import type { RunDetail } from "../../lib/api/client";

export function StageProgress({ stages }: { stages: RunDetail["stages"] }) {
  const completed = stages.filter((stage) => stage.status === "complete").length;
  return (
    <section className="run-section" aria-labelledby="stage-progress-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">StageProgress</p>
          <h2 id="stage-progress-heading">Pipeline progress</h2>
        </div>
        <strong>
          {completed}/{stages.length}
        </strong>
      </div>
      <div className="stage-progress">
        {stages.map((stage) => (
          <div className={`stage stage-${stage.status}`} key={stage.name}>
            <span />
            {stage.name}
          </div>
        ))}
      </div>
    </section>
  );
}
