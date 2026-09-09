import { Check } from "lucide-react";

const fields = ["external_id", "occurred_at", "name", "category", "region", "value"];

export function ColumnMapping({ headers }: { headers: string[] }) {
  return (
    <section className="wizard-card" aria-labelledby="mapping-heading">
      <p className="step-label">ColumnMapping</p>
      <h2 id="mapping-heading">Confirm the source columns</h2>
      <div className="mapping-grid">
        {fields.map((field) => {
          const matched = headers.includes(field);
          return (
            <div className={matched ? "mapping-row is-matched" : "mapping-row"} key={field}>
              <code>{field}</code>
              <span>
                {matched ? (
                  <>
                    <Check aria-hidden="true" /> Matched
                  </>
                ) : (
                  "Missing"
                )}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
