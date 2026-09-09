import { PageHeader } from "@/components/shell/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DealBoard } from "@/features/crm/deal-board";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const stages = new Set(["lead", "qualified", "proposal", "won", "lost"]);
export default async function DealsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { const raw = await searchParams; const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : ""; const stage = typeof raw.stage === "string" && stages.has(raw.stage) ? raw.stage : undefined; const result = await serverApi.listDeals({ q, ...(stage ? { stage } : {}), sort: "value-desc", page: 1 }); return <div className="space-y-7"><PageHeader eyebrow="Pipeline" title="Deals" description="Fifteen opportunities arranged from first lead through a recorded win or loss." /><form className="grid gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-[minmax(12rem,1fr)_12rem_auto]" method="get"><label className="sr-only" htmlFor="deal-search">Search deals</label><Input defaultValue={q} id="deal-search" name="q" placeholder="Search deal or company" /><label className="sr-only" htmlFor="deal-stage">Pipeline stage</label><select className="control" defaultValue={stage ?? ""} id="deal-stage" name="stage"><option value="">All stages</option><option value="lead">Lead</option><option value="qualified">Qualified</option><option value="proposal">Proposal</option><option value="won">Won</option><option value="lost">Lost</option></select><Button type="submit" variant="secondary">Apply</Button></form>{result.data.length ? <DealBoard deals={result.data} /> : <EmptyState filtered={Boolean(q || stage)} />}</div>; }
