import { Download } from "lucide-react";
import type { RunDetail } from "../../lib/api/client";

export function RejectedRowTable({ run }: { run: RunDetail }) {
  return (
    <section className="run-section" aria-labelledby="rejected-heading">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">RejectedRowTable</p>
          <h2 id="rejected-heading">Rejected rows</h2>
        </div>
        {run.rejectedRows.length > 0 && (
          <a className="button button-secondary" href={`/api/runs/${run.id}/rejected.csv`}>
            <Download aria-hidden="true" /> Download rejected rows
          </a>
        )}
      </div>
      {run.rejectedRows.length === 0 ? (
        <p className="quiet-success">No rows were rejected in this run.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Row</th>
                <th>Field</th>
                <th>Code</th>
                <th>What to change</th>
              </tr>
            </thead>
            <tbody>
              {run.rejectedRows.map((item) => (
                <tr key={`${item.rowNumber}-${item.field}`}>
                  <td>{item.rowNumber}</td>
                  <td>
                    <code>{item.field}</code>
                  </td>
                  <td>
                    <code>{item.code}</code>
                  </td>
                  <td>{item.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
