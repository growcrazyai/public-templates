import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { uploadEvents, type IngestionResult } from "../../lib/api/client";
import { ColumnMapping } from "./column-mapping";
import { FileDropzone } from "./file-dropzone";
import { FilePreview, type CsvPreview } from "./file-preview";
import { ImportProgress } from "./import-progress";
import { ImportResult } from "./import-result";
import { ValidationSummary, type ValidationCounts } from "./validation-summary";

const eventFields = ["external_id", "occurred_at", "name", "category", "region", "value"];
const transactionFields = ["external_id", "date", "category", "amount", "account"];
const transactionCategories = ["salary", "consulting", "housing", "groceries", "transport", "utilities", "insurance", "software", "travel"];

function parseCsv(text: string): CsvPreview {
  const lines = text.trim().split(/\r?\n/);
  return {
    headers: (lines.shift() ?? "").split(",").map((value) => value.trim()),
    rows: lines.map((line) => line.split(",").map((value) => value.trim())),
    rowCount: lines.length,
  };
}

function validate(preview: CsvPreview): ValidationCounts {
  const ids = new Set<string>();
  let rejected = 0;
  let duplicates = 0;
  const positions = Object.fromEntries(preview.headers.map((header, index) => [header, index]));
  for (const row of preview.rows) {
    const id = row[positions.external_id];
    if (ids.has(id)) duplicates += 1;
    else ids.add(id);
    const financial = preview.headers.includes("amount");
    const occurredAt = row[financial ? positions.date : positions.occurred_at];
    const value = Number(row[financial ? positions.amount : positions.value]);
    const category = row[positions.category];
    const region = row[positions.region];
    const account = row[positions.account];
    if (
      !id ||
      Number.isNaN(Date.parse(occurredAt)) ||
      !Number.isFinite(value) ||
      (!financial && value < 0) ||
      (financial ? !transactionCategories.includes(category) : !["handoff", "inspection", "repair", "review"].includes(category)) ||
      (financial ? !["operating", "reserve"].includes(account) : !["north", "south", "west"].includes(region))
    )
      rejected += 1;
  }
  return {
    total: preview.rowCount,
    rejected,
    duplicates,
    accepted: preview.rowCount - rejected - duplicates,
  };
}

export function IngestPage() {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<CsvPreview>();
  const [counts, setCounts] = useState<ValidationCounts>();
  const [progress, setProgress] = useState(0);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const mutation = useMutation<IngestionResult, Error>({
    mutationFn: async () => {
      if (!file) throw new Error("Choose a CSV file first");
      return uploadEvents(file, setProgress, idempotencyKey);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["aggregates"] });
      await queryClient.invalidateQueries({ queryKey: ["runs"] });
      await queryClient.invalidateQueries({ queryKey: ["events"] });
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      await queryClient.invalidateQueries({ queryKey: ["budgets"] });
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      await queryClient.invalidateQueries({ queryKey: ["forecast"] });
    },
  });

  async function selectFile(next: File) {
    setFile(next);
    setIdempotencyKey(crypto.randomUUID());
    setCounts(undefined);
    mutation.reset();
    setPreview(parseCsv(await next.text()));
  }

  const required = preview?.headers.includes("amount") ? transactionFields : eventFields;
  const mappingComplete = required.every((field) => preview?.headers.includes(field));
  return (
    <div className="page-stack">
      <header className="page-intro">
        <div>
          <p className="eyebrow">Ingest</p>
          <h1>Post actuals into the plan.</h1>
        </div>
        <p>
          Inspect dates, categories, signed amounts, and accounts before the service updates
          budgets, forecasts, and reports.
        </p>
      </header>
      <ol className="wizard-steps" aria-label="Import steps">
        <li className="is-active">Choose</li>
        <li className={preview ? "is-active" : ""}>Preview</li>
        <li className={counts ? "is-active" : ""}>Validate</li>
        <li className={mutation.data ? "is-active" : ""}>Result</li>
      </ol>
      {!file && <FileDropzone onFile={(next) => void selectFile(next)} />}
      {file && preview && (
        <>
          <FilePreview file={file} preview={preview} />
          <ColumnMapping headers={preview.headers} />
        </>
      )}
      {preview && !counts && (
        <div className="wizard-actions">
          <button
            className="button"
            disabled={!mappingComplete}
            onClick={() => setCounts(validate(preview))}
          >
            Validate {preview.rowCount.toLocaleString()} {preview.rowCount === 1 ? "row" : "rows"}
          </button>
          <button
            className="text-button"
            onClick={() => {
              setFile(undefined);
              setPreview(undefined);
            }}
          >
            Choose another file
          </button>
        </div>
      )}
      {counts && !mutation.data && (
        <>
          <ValidationSummary counts={counts} />
          {mutation.isPending ? (
            <ImportProgress progress={progress || 12} status={progress ? "processing" : "queued"} />
          ) : mutation.isError ? (
            <section className="wizard-card error-card">
              <p className="step-label">Failed</p>
              <h2>The import did not complete</h2>
              <p>{mutation.error.message}</p>
              <button className="button" onClick={() => mutation.mutate()}>
                Retry import
              </button>
            </section>
          ) : (
            <button className="button import-button" onClick={() => mutation.mutate()}>
              Queue import
            </button>
          )}
        </>
      )}
      {mutation.data && <ImportResult result={mutation.data} />}
    </div>
  );
}
