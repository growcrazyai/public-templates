import { ArrowUpRight, Clock3 } from "lucide-react";
import type { AskAnswer } from "../../lib/api/client";

export function AnswerHistory({ answers }: { answers: AskAnswer[] }) {
  return (
    <section className="ask-history" aria-labelledby="history-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Saved analysis</p>
          <h2 id="history-title">Eight questions, ready to inspect</h2>
        </div>
        <span className="history-count">{answers.length} answers</span>
      </div>
      <div className="history-list">
        {answers.map((answer) => (
          <a key={answer.id} href={`/ask/${encodeURIComponent(answer.id)}`}>
            <span className={`answer-status answer-status-${answer.status}`} />
            <div>
              <strong>{answer.question}</strong>
              <small>
                <Clock3 aria-hidden="true" /> {answer.chartType} · {answer.citations.length}{" "}
                citations
              </small>
            </div>
            <ArrowUpRight aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  );
}
