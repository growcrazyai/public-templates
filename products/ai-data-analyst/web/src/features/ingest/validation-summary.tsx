import { AlertTriangle, CheckCircle2, Copy } from "lucide-react";

export type ValidationCounts = {
  total: number;
  accepted: number;
  rejected: number;
  duplicates: number;
};

export function ValidationSummary({ counts }: { counts: ValidationCounts }) {
  return (
    <section className="wizard-card" aria-labelledby="validation-heading">
      <p className="step-label">ValidationSummary</p>
      <h2 id="validation-heading">The file is ready to queue</h2>
      <div className="validation-grid">
        <article>
          <CheckCircle2 aria-hidden="true" />
          <strong>{counts.accepted}</strong>
          <span>valid rows</span>
        </article>
        <article>
          <AlertTriangle aria-hidden="true" />
          <strong>{counts.rejected}</strong>
          <span>invalid rows</span>
        </article>
        <article>
          <Copy aria-hidden="true" />
          <strong>{counts.duplicates}</strong>
          <span>duplicate rows</span>
        </article>
      </div>
      <p className="helper">
        Preview validation is advisory. Canonical counts come from the service transaction.
      </p>
    </section>
  );
}
