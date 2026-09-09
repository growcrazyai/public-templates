import { FileUp } from "lucide-react";
import { useState, type DragEvent } from "react";

export function FileDropzone({ onFile }: { onFile: (file: File) => void }) {
  const [dragActive, setDragActive] = useState(false);

  function takeFile(file?: File) {
    if (file?.name.toLowerCase().endsWith(".csv")) onFile(file);
  }

  function drop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    takeFile(event.dataTransfer.files[0]);
  }

  return (
    <section className="wizard-card" aria-labelledby="dropzone-heading">
      <p className="step-label">FileDropzone</p>
      <label
        className={`dropzone${dragActive ? " is-drag-active" : ""}`}
        onDragEnter={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={drop}
      >
        <FileUp aria-hidden="true" />
        <strong id="dropzone-heading">
          {dragActive ? "Release to inspect the CSV" : "Drop a CSV export here"}
        </strong>
        <span>or choose sample-transactions.csv · maximum 10 MB</span>
        <input
          aria-label="Choose CSV file"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => takeFile(event.target.files?.[0])}
        />
      </label>
    </section>
  );
}
