import { ArrowRight, CheckCircle2, TriangleAlert } from "lucide-react";
import type { IngestionResult } from "../../lib/api/client";

export function ImportResult({ result }: { result: IngestionResult }) {
  const partial = result.status === "partially-succeeded";
  return (
    <section
      className={`wizard-card import-result${partial ? " is-partial" : " is-success"}`}
      aria-labelledby="result-heading"
    >
      <p className="step-label">ImportResult</p>
      {partial ? <TriangleAlert aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
      <h2 id="result-heading">
        {partial ? "Import completed with row issues" : "Import completed"}
      </h2>
      <p>
        {result.acceptedCount} accepted · {result.rejectedCount} rejected · {result.duplicateCount}{" "}
        duplicates
      </p>
      <div className="button-row">
        <a className="button" href={`/runs/${result.id}`}>
          Inspect run <ArrowRight aria-hidden="true" />
        </a>
        <a className="button button-secondary" href="/">
          View updated overview
        </a>
      </div>
    </section>
  );
}
