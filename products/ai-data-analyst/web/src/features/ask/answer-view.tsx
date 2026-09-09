import { BookOpenCheck, Database, TerminalSquare } from "lucide-react";
import type { AskAnswer } from "../../lib/api/client";
import { AnswerChart } from "./answer-chart";

const time = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function AnswerView({ answer, streamedText }: { answer: AskAnswer; streamedText?: string }) {
  if (answer.status === "unanswerable")
    return (
      <section className="ask-unanswerable" aria-live="polite">
        <p className="eyebrow">No grounded answer</p>
        <h2>I can’t answer that from this record.</h2>
        <p>{answer.narrative}</p>
        <p className="helper">No aggregate query ran and no citation was invented.</p>
      </section>
    );

  return (
    <article className="answer-stack">
      <header className="answer-header">
        <div>
          <p className="eyebrow">Grounded answer</p>
          <h2>{answer.question}</h2>
        </div>
        <time dateTime={answer.createdAt}>{time.format(new Date(answer.createdAt))} UTC</time>
      </header>
      <p className="answer-narrative" aria-live="polite">
        {streamedText || answer.narrative}
      </p>
      <AnswerChart answer={answer} />
      <div className="answer-grounding-grid">
        <section aria-labelledby="grounding-title">
          <div className="answer-section-title">
            <BookOpenCheck aria-hidden="true" />
            <h3 id="grounding-title">Grounding citations</h3>
          </div>
          <ol className="citation-list">
            {answer.citations.map((citation) => (
              <li key={citation.glossaryId}>
                <div>
                  <strong>{citation.term}</strong>
                  <span>{Math.round(citation.similarity * 100)}% match</span>
                </div>
                <p>{citation.definition}</p>
                <code>{citation.measure}</code>
              </li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="query-title">
          <div className="answer-section-title">
            <TerminalSquare aria-hidden="true" />
            <h3 id="query-title">Query that ran</h3>
          </div>
          <pre className="query-proof">
            <code>{answer.queryText}</code>
          </pre>
          <p className="query-source">
            <Database aria-hidden="true" /> Accepted events · UTC · deterministic adapter
          </p>
        </section>
      </div>
    </article>
  );
}
