import { useQuery } from "@tanstack/react-query";
import { Download, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { api } from "../../lib/api/client";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function ReportsPage() {
  const [month, setMonth] = useState("2026-08");
  const report = useQuery({ queryKey: ["reports", month], queryFn: () => api.report(month) });
  if (report.isPending) return <Skeleton rows={10} label="Preparing statement" />;
  if (report.isError) return <ErrorState retry={() => void report.refetch()} />;
  const statement = report.data.data;
  return <div className="page-stack reports-page">
    <header className="page-intro"><div><p className="eyebrow">Reports</p><h1>Monthly statement</h1><p>Posted income and expense totals, grouped without hiding refunds.</p></div><label className="month-control">Statement month<input type="month" value={month} min="2025-09" max="2026-08" onChange={(event) => setMonth(event.target.value)} /></label></header>
    <section className="statement-totals" aria-label="Statement totals"><article><span>Income</span><strong>{money.format(statement.totals.income)}</strong></article><article><span>Expenses</span><strong>{money.format(statement.totals.expenses)}</strong></article><article><span>Net</span><strong>{money.format(statement.totals.net)}</strong></article></section>
    <section className="data-panel statement-panel"><div className="panel-heading"><div><p className="eyebrow">Posted ledger</p><h2>Income and expense by category</h2></div><a className="button button-secondary button-small" href={`/api/reports/monthly.csv?month=${month}`}><Download aria-hidden="true" /> Export {new Date(`${month}-02T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })} CSV</a></div><div className="table-scroll"><table aria-label="Monthly statement by category"><thead><tr><th>Category</th><th>Class</th><th>Amount</th><th>Share</th></tr></thead><tbody>{statement.rows.map((row) => { const base = row.kind === "income" ? statement.totals.income : statement.totals.expenses; return <tr key={row.category}><th scope="row">{row.category}</th><td>{row.kind}</td><td>{money.format(row.total)}</td><td>{base ? `${((row.total / base) * 100).toFixed(1)}%` : "0.0%"}</td></tr>; })}</tbody></table></div><footer className="statement-foot"><FileSpreadsheet aria-hidden="true" /><p>CSV totals are emitted from this same grouped statement response.</p></footer></section>
  </div>;
}
