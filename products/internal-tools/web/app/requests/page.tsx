import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { RequestsController } from "@/features/requests/use-requests";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

const statuses = new Set(["draft", "submitted", "approved", "rejected", "archived"]);
const types = new Set(["expense", "access", "purchase"]);
const sorts = new Set(["updated-desc", "updated-asc", "title-asc", "title-desc"]);

export default async function RequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseQuery(await searchParams);
  const initialData = await serverApi.listRequests(query);
  return <div className="space-y-7">
    <PageHeader eyebrow="Operations" title="Requests" description="Draft, route, and track expense, access, and purchase requests." actions={<Button asChild><Link href="/requests/new"><Icon className="size-4" name="plus" />New request</Link></Button>} />
    <RequestsController initialData={initialData} query={query} />
  </div>;
}

function parseQuery(raw: Record<string, string | string[] | undefined>) {
  const candidate = typeof raw.page === "string" ? Number(raw.page) : 1;
  return {
    q: typeof raw.q === "string" ? raw.q.slice(0, 120) : "",
    ...(typeof raw.status === "string" && statuses.has(raw.status) ? { status: raw.status as "draft" | "submitted" | "approved" | "rejected" | "archived" } : {}),
    ...(typeof raw.type === "string" && types.has(raw.type) ? { type: raw.type as "expense" | "access" | "purchase" } : {}),
    sort: typeof raw.sort === "string" && sorts.has(raw.sort) ? raw.sort as "updated-desc" | "updated-asc" | "title-asc" | "title-desc" : "updated-desc",
    page: Number.isInteger(candidate) && candidate > 0 ? candidate : 1,
  };
}
