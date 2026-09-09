import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const requests = await serverApi.listRequests({ q: "", sort: "updated-desc", page: 1 });
  const submitted = await serverApi.listRequests({ q: "", status: "submitted", sort: "updated-desc", page: 1 });
  const drafts = await serverApi.listRequests({ q: "", status: "draft", sort: "updated-desc", page: 1 });
  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Operations desk" title="Route everyday work without losing the decision" description="Submit requests, clear the approval queue, and retain a readable activity trail." actions={<Button asChild><Link href="/requests/new"><Icon className="size-4" name="plus" />New request</Link></Button>} />
      <section aria-label="Collection summary" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3">
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">All seeded requests</p><p className="mt-3 text-3xl font-semibold">{requests.pageInfo.total}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Awaiting a decision</p><p className="mt-3 text-3xl font-semibold">{submitted.pageInfo.total}</p></div>
        <div className="bg-surface p-5"><p className="text-sm text-muted-foreground">Drafts to finish</p><p className="mt-3 text-3xl font-semibold">{drafts.pageInfo.total}</p></div>
      </section>
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Recent activity</p>
        <h2 className="mt-3 text-xl font-semibold">Requests needing context</h2>
        <div className="mt-5 divide-y divide-border">
          {requests.data.slice(0, 4).map((item) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/requests/${item.id}`} key={item.id}><span className="min-w-0"><span className="block truncate font-medium">{item.title}</span><span className="mt-1 block text-sm capitalize text-muted-foreground">{item.status} · {item.type}</span></span><Icon className="size-4 shrink-0" name="chevron" /></Link>)}
        </div>
      </section>
    </div>
  );
}
