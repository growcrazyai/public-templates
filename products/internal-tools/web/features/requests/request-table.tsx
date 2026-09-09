import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { InternalRequest } from "@/lib/api/client";
import type { components } from "@/lib/api/generated/schema";

type PageInfo = components["schemas"]["PageInfo"];
export type RequestsQuery = {
  q: string;
  status?: "draft" | "submitted" | "approved" | "rejected" | "archived";
  type?: "expense" | "access" | "purchase";
  approverId?: string;
  sort: "updated-desc" | "updated-asc" | "title-asc" | "title-desc";
  page: number;
};

const statusStyles = {
  draft: "bg-surface-raised text-muted-foreground",
  submitted: "bg-accent-soft text-accent-strong",
  approved: "bg-success/15 text-success",
  rejected: "bg-destructive/10 text-destructive",
  archived: "bg-surface-raised text-muted-foreground",
} as const;

export function RequestFilters({ query, compact = false }: { query: RequestsQuery; compact?: boolean }) {
  return (
    <form className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-[minmax(12rem,1fr)_10rem_10rem_12rem_auto]" method="get">
      <div className="relative">
        <label className="sr-only" htmlFor="request-search">Search requests</label>
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" name="search" />
        <Input className="pl-10" defaultValue={query.q} id="request-search" maxLength={120} name="q" placeholder="Search requests" />
      </div>
      <label className="sr-only" htmlFor="request-status">Status</label>
      <select className="control" defaultValue={query.status ?? ""} id="request-status" name="status" disabled={compact}>
        <option value="">All statuses</option>
        <option value="draft">Draft</option><option value="submitted">Submitted</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="archived">Archived</option>
      </select>
      <label className="sr-only" htmlFor="request-type">Type</label>
      <select className="control" defaultValue={query.type ?? ""} id="request-type" name="type">
        <option value="">All types</option><option value="expense">Expense</option><option value="access">Access</option><option value="purchase">Purchase</option>
      </select>
      <label className="sr-only" htmlFor="request-sort">Sort requests</label>
      <select className="control" defaultValue={query.sort} id="request-sort" name="sort">
        <option value="updated-desc">Recently updated</option><option value="updated-asc">Oldest updated</option><option value="title-asc">Title A to Z</option><option value="title-desc">Title Z to A</option>
      </select>
      {query.approverId ? <input type="hidden" name="approverId" value={query.approverId} /> : null}
      {compact && query.status ? <input type="hidden" name="status" value={query.status} /> : null}
      <Button type="submit" variant="secondary">Apply</Button>
    </form>
  );
}

export function RequestTable({ requests, pageInfo, query, basePath = "/requests" }: { requests: InternalRequest[]; pageInfo: PageInfo; query: RequestsQuery; basePath?: string }) {
  return (
    <section aria-labelledby="request-count" className="space-y-4">
      <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <p id="request-count">{pageInfo.total} requests</p>
        <p>Page {pageInfo.page} of {Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize))}</p>
      </div>
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="hidden grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] gap-4 border-b border-border px-5 py-3 text-xs font-semibold text-muted-foreground md:grid">
          <span>Request</span><span>Type</span><span>Status</span><span>Approver</span>
        </div>
        <div className="divide-y divide-border">
          {requests.map((item) => (
            <article className="grid gap-3 px-4 py-4 transition-colors hover:bg-surface-raised md:grid-cols-[minmax(0,1fr)_8rem_8rem_10rem] md:items-center md:gap-4 md:px-5" key={item.id}>
              <div className="min-w-0">
                <Link className="font-semibold hover:text-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" href={`/requests/${item.id}`}>{item.title}</Link>
                <p className="mt-1 truncate text-sm text-muted-foreground">{item.requesterName} · {item.costCenter}</p>
              </div>
              <span className="text-sm text-muted-foreground">{label(item.type)}</span>
              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[item.status]}`}>{label(item.status)}</span>
              <span className="text-sm text-muted-foreground">{item.approver.name}</span>
            </article>
          ))}
        </div>
      </div>
      <nav aria-label="Request pages" className="flex justify-end gap-2">
        {pageInfo.page > 1 ? <Button asChild variant="secondary"><Link href={requestsHref(basePath, query, pageInfo.page - 1)}>Previous page</Link></Button> : null}
        {pageInfo.hasNext ? <Button asChild variant="secondary"><Link href={requestsHref(basePath, query, pageInfo.page + 1)}>Next page</Link></Button> : null}
      </nav>
    </section>
  );
}

function requestsHref(basePath: string, query: RequestsQuery, page: number) {
  const params = new URLSearchParams({ q: query.q, sort: query.sort, page: String(page) });
  if (query.status) params.set("status", query.status);
  if (query.type) params.set("type", query.type);
  if (query.approverId) params.set("approverId", query.approverId);
  return `${basePath}?${params.toString()}`;
}

function label(value: string) {
  return `${value[0]!.toUpperCase()}${value.slice(1)}`;
}
