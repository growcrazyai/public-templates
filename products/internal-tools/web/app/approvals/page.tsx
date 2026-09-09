import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { RequestsController } from "@/features/requests/use-requests";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

const approvers = {
  "67b000000000000000000001": "Leah Chen",
  "67b000000000000000000002": "Owen Brooks",
} as const;

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const approverId = typeof raw.approverId === "string" && raw.approverId in approvers ? raw.approverId as keyof typeof approvers : "67b000000000000000000001";
  const type = typeof raw.type === "string" && ["expense", "access", "purchase"].includes(raw.type) ? raw.type as "expense" | "access" | "purchase" : undefined;
  const pageCandidate = typeof raw.page === "string" ? Number(raw.page) : 1;
  const query = { q: typeof raw.q === "string" ? raw.q.slice(0, 120) : "", status: "submitted" as const, ...(type ? { type } : {}), approverId, sort: "updated-desc" as const, page: Number.isInteger(pageCandidate) && pageCandidate > 0 ? pageCandidate : 1 };
  const initialData = await serverApi.listRequests(query);
  return <div className="space-y-7">
    <PageHeader eyebrow="Approver view" title="Approval queue" description={`Submitted requests assigned to ${approvers[approverId]}.`} actions={<div className="flex gap-2"><Button asChild variant={approverId.endsWith("1") ? "primary" : "secondary"}><Link href="/approvals?approverId=67b000000000000000000001">Leah</Link></Button><Button asChild variant={approverId.endsWith("2") ? "primary" : "secondary"}><Link href="/approvals?approverId=67b000000000000000000002">Owen</Link></Button></div>} />
    <RequestsController approval initialData={initialData} query={query} />
  </div>;
}
