import { ArrowRight, RefreshCw, Sparkles } from "lucide-react";
import { FormEvent, useState } from "react";
import { api, type AskAnswer } from "../../lib/api/client";
import { AnswerView } from "./answer-view";

export const suggestions = [
  "What is total revenue?",
  "How many events were recorded by category?",
  "How did event volume change over time?",
  "What is average revenue per event?",
] as const;

type AskState = "idle" | "streaming" | "complete" | "unanswerable" | "error";

export function QuestionComposer({ onSaved }: { onSaved: () => void }) {
  const [question, setQuestion] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const [state, setState] = useState<AskState>("idle");
  const [stage, setStage] = useState("");
  const [streamedText, setStreamedText] = useState("");
  const [answer, setAnswer] = useState<AskAnswer>();
  const [error, setError] = useState("");

  async function submit(value: string) {
    const next = value.trim();
    if (next.length < 3) return;
    setLastQuestion(next);
    setState("streaming");
    setStage("Resolving metric glossary");
    setStreamedText("");
    setAnswer(undefined);
    setError("");
    try {
      const result = await api.ask(next, {
        onStatus: setStage,
        onToken: (token) => setStreamedText((current) => current + token),
      });
      setAnswer(result);
      setState(result.status === "complete" ? "complete" : "unanswerable");
      onSaved();
    } catch (cause) {
      setState("error");
      setError(cause instanceof Error ? cause.message : "The question could not be answered");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(question);
  }

  return (
    <section className="ask-composer" aria-labelledby="ask-title">
      <div className="ask-composer-heading">
        <div>
          <p className="eyebrow">Ask the accepted record</p>
          <h1 id="ask-title">A charted answer, with its working shown.</h1>
        </div>
        <p>
          Groundline resolves terms against ten metric definitions, runs a bounded aggregate, and
          saves the result with citations.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="question-form">
        <label htmlFor="question">Question</label>
        <div>
          <textarea
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            minLength={3}
            maxLength={240}
            rows={3}
            placeholder="Ask about revenue, event volume, categories, or trends…"
            disabled={state === "streaming"}
          />
          <button className="button" disabled={state === "streaming" || question.trim().length < 3}>
            {state === "streaming" ? (
              <RefreshCw className="spin" aria-hidden="true" />
            ) : (
              <ArrowRight aria-hidden="true" />
            )}
            {state === "streaming" ? "Answering" : "Run analysis"}
          </button>
        </div>
      </form>
      {state === "idle" && (
        <div className="suggestion-field">
          <p>
            <Sparkles aria-hidden="true" /> Suggested questions
          </p>
          <div>
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => {
                  setQuestion(suggestion);
                  void submit(suggestion);
                }}
              >
                {suggestion} <ArrowRight aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
      {state === "streaming" && (
        <div className="streaming-answer" role="status">
          <span className="stream-pulse" />
          <div>
            <strong>{stage}</strong>
            <p>{streamedText || "Reading the accepted event record…"}</p>
          </div>
        </div>
      )}
      {state === "error" && (
        <div className="ask-error" role="alert">
          <div>
            <p className="eyebrow">Provider error</p>
            <h2>The answer stopped before a result was saved.</h2>
            <p>{error}</p>
          </div>
          <button className="button button-secondary" onClick={() => void submit(lastQuestion)}>
            <RefreshCw aria-hidden="true" /> Retry question
          </button>
        </div>
      )}
      {answer && (state === "complete" || state === "unanswerable") && (
        <AnswerView answer={answer} streamedText={streamedText} />
      )}
    </section>
  );
}
