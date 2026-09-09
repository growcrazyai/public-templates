import { PageHeader } from "@/components/shell/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { CompaniesTable, RecordFilters } from "@/features/crm/record-table";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const sorts = new Set(["name-asc", "name-desc", "updated-desc"]);
export default async function CompaniesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { const raw = await searchParams; const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : ""; const sort = typeof raw.sort === "string" && sorts.has(raw.sort) ? raw.sort : "name-asc"; const candidate = typeof raw.page === "string" ? Number(raw.page) : 1; const page = Number.isInteger(candidate) && candidate > 0 ? candidate : 1; const result = await serverApi.listCompanies({ q, sort, page }); return <div className="space-y-7"><PageHeader eyebrow="Accounts" title="Companies" description="Company records join contacts, live deals, and the activity history around each account." /><RecordFilters kind="companies" q={q} sort={sort} />{result.data.length ? <CompaniesTable companies={result.data} pageInfo={result.pageInfo} q={q} sort={sort} /> : <EmptyState filtered={Boolean(q)} />}</div>; }
