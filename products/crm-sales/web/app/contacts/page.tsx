import { PageHeader } from "@/components/shell/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { ContactsTable, RecordFilters } from "@/features/crm/record-table";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const sorts = new Set(["name-asc", "name-desc", "updated-desc"]);
export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) { const raw = await searchParams; const q = typeof raw.q === "string" ? raw.q.slice(0, 120) : ""; const sort = typeof raw.sort === "string" && sorts.has(raw.sort) ? raw.sort : "name-asc"; const candidate = typeof raw.page === "string" ? Number(raw.page) : 1; const page = Number.isInteger(candidate) && candidate > 0 ? candidate : 1; const result = await serverApi.listContacts({ q, sort, page }); return <div className="space-y-7"><PageHeader eyebrow="Relationships" title="Contacts" description="Twenty-four buying, finance, and operations contacts linked to their company records." /><RecordFilters kind="contacts" q={q} sort={sort} />{result.data.length ? <ContactsTable contacts={result.data} pageInfo={result.pageInfo} q={q} sort={sort} /> : <EmptyState filtered={Boolean(q)} />}</div>; }
