import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, PencilLine, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { ErrorState } from "../../components/states/error-state";
import { Skeleton } from "../../components/states/skeleton";
import { ApiError, api, type Budget } from "../../lib/api/client";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function BudgetRow({ budget, onSaved }: { budget: Budget; onSaved: (budget: Budget) => void }) {
  const [amount, setAmount] = useState(String(budget.amount));
  const mutation = useMutation({
    mutationFn: () => api.updateBudget(budget.month, budget.category, Number(amount), budget.version),
    onSuccess: (result) => onSaved(result.data),
  });
  const favorable = budget.variance >= 0;
  const conflict = mutation.error instanceof ApiError && mutation.error.code === "concurrent_edit";
  return <>
    <tr>
      <th scope="row"><strong>{budget.category}</strong><small>{budget.kind}</small></th>
      <td><label className="budget-input"><span className="sr-only">{budget.category[0].toUpperCase() + budget.category.slice(1)} budget</span><span>$</span><input aria-label={`${budget.category[0].toUpperCase() + budget.category.slice(1)} budget`} type="number" min="0" value={amount} onChange={(event) => setAmount(event.target.value)} /></label></td>
      <td>{money.format(budget.actual)}</td>
      <td><span className={favorable ? "variance favorable" : "variance unfavorable"}>{favorable ? <Check aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}{favorable ? "+" : "−"}{money.format(Math.abs(budget.variance))}</span></td>
      <td><button className="icon-button" aria-label={`Save ${budget.category} budget`} disabled={mutation.isPending} onClick={() => mutation.mutate()}><PencilLine aria-hidden="true" /></button></td>
    </tr>
    {mutation.isSuccess && <tr className="budget-message"><td colSpan={5} role="status">{budget.category[0].toUpperCase() + budget.category.slice(1)} budget saved at version {mutation.data.data.version}.</td></tr>}
    {conflict && <tr className="budget-message"><td colSpan={5} role="alert">This row changed in another session. Reload its latest value before saving.</td></tr>}
  </>;
}

export function BudgetsPage() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState("2026-08");
  const budgets = useQuery({ queryKey: ["budgets", month], queryFn: () => api.budgets(month) });
  if (budgets.isPending) return <Skeleton rows={10} label="Loading budget grid" />;
  if (budgets.isError) return <ErrorState retry={() => void budgets.refetch()} />;
  const updateCached = (changed: Budget) => queryClient.setQueryData(["budgets", month], { ...budgets.data, data: budgets.data.data.map((item) => item.category === changed.category ? changed : item) });
  return <div className="page-stack budget-page">
    <header className="page-intro"><div><p className="eyebrow">Budgets</p><h1>August plan</h1></div><label className="month-control">Working month<input type="month" value={month} min="2025-09" max="2026-08" onChange={(event) => setMonth(event.target.value)} /></label></header>
    <section className="budget-summary"><div><span>Planned income</span><strong>{money.format(budgets.data.data.filter((row) => row.kind === "income").reduce((sum, row) => sum + row.amount, 0))}</strong></div><div><span>Expense ceiling</span><strong>{money.format(budgets.data.data.filter((row) => row.kind === "expense").reduce((sum, row) => sum + row.amount, 0))}</strong></div><p>Positive variance is favorable: income above plan or spending below its ceiling.</p></section>
    <section className="data-panel budget-grid"><div className="panel-heading"><div><p className="eyebrow">Month grid</p><h2>Budget against posted actuals</h2></div><p>Amounts save inline with row-level version checks.</p></div><div className="table-scroll"><table aria-label="Monthly budgets"><thead><tr><th>Category</th><th>Budget</th><th>Actual</th><th>Variance</th><th>Save</th></tr></thead><tbody>{budgets.data.data.map((budget) => <BudgetRow key={budget.category} budget={budget} onSaved={updateCached} />)}</tbody></table></div></section>
  </div>;
}
