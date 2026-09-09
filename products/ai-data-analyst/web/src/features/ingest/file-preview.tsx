export type CsvPreview = { headers: string[]; rows: string[][]; rowCount: number };

export function FilePreview({ file, preview }: { file: File; preview: CsvPreview }) {
  return (
    <section className="wizard-card" aria-labelledby="preview-heading">
      <div className="panel-heading">
        <div>
          <p className="step-label">FilePreview</p>
          <h2 id="preview-heading">{file.name}</h2>
        </div>
        <span className="file-meta">
          {preview.rowCount.toLocaleString()} rows · {(file.size / 1024).toFixed(1)} KB
        </span>
      </div>
      <div className="table-scroll preview-table">
        <table>
          <thead>
            <tr>
              {preview.headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.rows.slice(0, 4).map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={preview.headers[cellIndex]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="helper">
        First four rows shown. The service validates every row before persistence.
      </p>
    </section>
  );
}
