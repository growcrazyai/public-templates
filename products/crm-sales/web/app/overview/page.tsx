import Link from "next/link";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ActivityTimeline } from "@/features/crm/activity-timeline";
import { money } from "@/features/crm/deal-board";
import { serverApi } from "@/lib/api/server";

export const dynamic = "force-dynamic";
const stages = ["lead", "qualified", "proposal", "won", "lost"] as const;

export default async function OverviewPage() {
  const [deals, activities] = await Promise.all([
    serverApi.listDeals({ q: "", sort: "value-desc", page: 1 }),
    serverApi.listActivities({ sort: "occurred-desc", page: 1 }),
  ]);
  return <div className="space-y-8">
    <PageHeader eyebrow="Sales desk" title="See the pipeline and the work around it" description="Move from company context to the next deal conversation without losing the record trail." actions={<Button asChild><Link href="/deals">Review pipeline</Link></Button>} />
    <section aria-label="Pipeline value by stage" className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
      {stages.map((stage) => { const items = deals.data.filter((deal) => deal.stage === stage); return <div className="bg-surface p-5" key={stage}><p className="text-sm capitalize text-muted-foreground">{stage}</p><p className="mt-3 text-2xl font-semibold">{money(items.reduce((sum, deal) => sum + deal.value, 0))}</p><p className="mt-1 text-xs text-muted-foreground">{items.length} deals</p></div>; })}
    </section>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="rounded-xl border border-border bg-surface p-5 md:p-7"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">Priority opportunities</p><h2 className="mt-3 text-xl font-semibold">Largest open deals</h2><div className="mt-5 divide-y divide-border">{deals.data.filter((deal) => deal.stage !== "won" && deal.stage !== "lost").slice(0, 5).map((deal) => <Link className="flex min-h-14 items-center justify-between gap-4 py-3 hover:text-accent-strong" href={`/deals/${deal.id}`} key={deal.id}><span className="min-w-0"><strong className="block truncate">{deal.name}</strong><span className="mt-1 block text-sm text-muted-foreground">{deal.companyName} · {deal.stage}</span></span><span className="shrink-0 font-semibold">{money(deal.value)}</span></Link>)}</div></section>
      <ActivityTimeline activities={activities.data.slice(0, 6)} />
    </div>
  </div>;
}
