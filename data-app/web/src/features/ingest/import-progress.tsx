export function ImportProgress({
  progress,
  status,
}: {
  progress: number;
  status: "queued" | "processing" | "retrying";
}) {
  return (
    <section className="wizard-card" aria-labelledby="progress-heading" aria-live="polite">
      <p className="step-label">ImportProgress</p>
      <h2 id="progress-heading">
        {status === "queued"
          ? "Import queued"
          : status === "retrying"
            ? "Retrying import"
            : "Validating and persisting rows"}
      </h2>
      <progress value={progress} max={100}>
        {progress}%
      </progress>
      <p>{progress}% uploaded · the selected file remains available until completion.</p>
    </section>
  );
}
