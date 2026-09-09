import { EmptyState } from "../components/states/empty-state";
import { ErrorState } from "../components/states/error-state";
import { Skeleton } from "../components/states/skeleton";

const ingestionStates = [
  "Idle",
  "Drag active",
  "Validating",
  "Queued",
  "Processing",
  "Succeeded",
  "Partially succeeded",
  "Failed",
  "Retrying",
];

export function StateGallery() {
  return (
    <div className="page-stack state-gallery">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Development proof</p>
          <h1>Every consequential state, in reach.</h1>
        </div>
        <p>
          Deterministic specimens keep failure and transition work visible during product changes.
        </p>
      </header>
      <section>
        <h2>Query states</h2>
        <div className="state-grid">
          <article>
            <h3>Initial loading</h3>
            <Skeleton rows={3} />
          </article>
          <article>
            <h3>Populated</h3>
            <p className="state-value">600 accepted events</p>
          </article>
          <article>
            <h3>Empty source</h3>
            <EmptyState />
          </article>
          <article>
            <h3>Filtered empty</h3>
            <EmptyState filtered />
          </article>
          <article>
            <h3>Recoverable error</h3>
            <ErrorState retry={() => {}} />
          </article>
          <article>
            <h3>Stale and refreshing</h3>
            <p className="refreshing">
              <span /> Existing values remain visible while the query refreshes.
            </p>
          </article>
        </div>
      </section>
      <section>
        <h2>Ingestion states</h2>
        <div className="ingestion-state-row">
          {ingestionStates.map((state) => (
            <article key={state} data-state={state.toLowerCase().replaceAll(" ", "-")}>
              <span className="state-dot" />
              <h3>{state}</h3>
              <p>
                {state === "Failed"
                  ? "The selected file and mapping remain available for retry."
                  : "A stable checkpoint in the import lifecycle."}
              </p>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>Planning states</h2>
        <div className="financial-state-row">
          <article><span className="state-dot" /><h3>Budget saving</h3><p>The edited row is locked while its versioned update is pending.</p></article>
          <article><span className="state-dot" /><h3>Favorable variance</h3><p>Income above plan and spending below ceiling share one explicit rule.</p></article>
          <article><span className="state-dot" /><h3>Concurrent edit</h3><p>A stale version keeps the local value visible and asks for the latest row.</p></article>
          <article><span className="state-dot" /><h3>Actual month</h3><p>Posted monthly net values remain distinct from computed points.</p></article>
          <article><span className="state-dot" /><h3>Projected month</h3><p>A dashed series carries the named trailing-average calculation.</p></article>
          <article><span className="state-dot" /><h3>Signed refund</h3><p>Refunds reduce their expense category without disappearing from the ledger.</p></article>
        </div>
      </section>
    </div>
  );
}
