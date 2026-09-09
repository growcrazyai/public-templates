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
        <h2>Grounded answer states</h2>
        <div className="state-grid ask-state-grid">
          <article data-state="empty-with-suggestions">
            <h3>Empty with suggestions</h3>
            <p>Four seeded questions introduce the supported metric vocabulary.</p>
          </article>
          <article data-state="streaming">
            <span className="stream-pulse" />
            <h3>Streaming</h3>
            <p>Resolving glossary, running aggregate, then receiving narrative tokens.</p>
          </article>
          <article data-state="complete-with-chart">
            <h3>Complete with chart</h3>
            <p className="state-value">74,700 units</p>
          </article>
          <article data-state="unanswerable">
            <h3>Unanswerable</h3>
            <p>I can’t ground this in the accepted event record.</p>
          </article>
          <article data-state="provider-error">
            <h3>Provider error</h3>
            <p>The question and retry action remain available.</p>
          </article>
          <article data-state="retry">
            <h3>Retry</h3>
            <button className="button button-secondary">Retry question</button>
          </article>
        </div>
      </section>
    </div>
  );
}
